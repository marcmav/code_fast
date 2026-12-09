let state = {
  step: 0,
  userId: "AFR-AO-1001",
  dataGB: 0.34, // ~342.5 MB from AFR-AO-1001
  minutes: 18,
  sms: 9,
  usageTypes: ["Redes sociais", "Streaming"],
  peakTime: "Noite",
  budget: 7000,
  selectedPlanId: "flex20",
  apiRecommendation: null,
  apiLoading: false,
  apiError: null,
};

function buildDatasetPayload() {
  const baseUser = AFRICELL_DATASET_AFR_AO_1001.users[0];
  const dataUsedMb = Number((state.dataGB * 1024).toFixed(1));
  const dataAllocatedMb = baseUser.data_allocated_mb;
  const dataRemainingMb = Number(Math.max(0, dataAllocatedMb - dataUsedMb).toFixed(1));

  return {
    dataset: {
      operator: AFRICELL_DATASET_AFR_AO_1001.operator,
      country: AFRICELL_DATASET_AFR_AO_1001.country,
      currency: AFRICELL_DATASET_AFR_AO_1001.currency,
      period: AFRICELL_DATASET_AFR_AO_1001.period,
      record_count: 1,
      users: [
        {
          ...baseUser,
          user_id: state.userId,
          data_used_mb: dataUsedMb,
          data_remaining_mb: dataRemainingMb,
          voice_minutes_used: state.minutes,
          sms_sent: state.sms,
          status: dataRemainingMb <= 0 ? "quota_exhausted" : baseUser.status,
        },
      ],
    },
    max_users_per_batch: 10,
  };
}

async function fetchQwenRecommendation() {
  state.apiLoading = true;
  state.apiError = null;
  if (state.step === 3 || state.step === 4) {
    render();
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/recommendations/next-month`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildDatasetPayload()),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || `Erro HTTP ${res.status}`);
    }

    const data = await res.json();
    const rec = data.recommendations?.[0] || null;
    state.apiRecommendation = rec;

    if (rec?.recommended_plan) {
      const matched = plans.find(
        (p) => p.name.toLowerCase() === rec.recommended_plan.toLowerCase()
      );
      if (matched) {
        state.selectedPlanId = matched.id;
      }
    }
  } catch (err) {
    state.apiError = err instanceof Error ? err.message : "Falha ao contactar a API.";
  } finally {
    state.apiLoading = false;
    if (state.step === 3 || state.step === 4) {
      render();
    }
  }
}

function goTo(step) {
  state.step = step;
  closePopup();
  render();
  if (step === 3) {
    fetchQwenRecommendation();
  }
}

function prevStep() {
  if (state.step > 0) {
    goTo(state.step - 1);
  }
}

function toggleUsageType(type) {
  if (state.usageTypes.includes(type)) {
    state.usageTypes = state.usageTypes.filter((item) => item !== type);
  } else {
    state.usageTypes.push(type);
  }
  render();
}

function setPeakTime(time) {
  state.peakTime = time;
  render();
}

function selectPlan(planId) {
  state.selectedPlanId = planId;
  render();
}

function openPopup() {
  const rec = state.apiRecommendation;
  const chosen = plans.find((p) => p.id === state.selectedPlanId) || plans[0];
  const modalDesc = document.getElementById("modalDesc");

  if (rec && state.selectedPlanId === (plans.find((p) => p.name.toLowerCase() === rec.recommended_plan.toLowerCase())?.id || state.selectedPlanId)) {
    modalDesc.innerText = `Selecionaste ${rec.recommended_plan} (${formatKz(rec.estimated_next_month_spend_aoa)}/mês estimado) para ${rec.user_id}. Nenhum plano real foi ativado.`;
    return;
  }

  modalDesc.innerText = `Selecionaste o ${chosen.name} por ${formatKz(chosen.price)}/mês. Nenhum plano real foi ativado.`;
}

function closePopup() {
  const overlay = document.getElementById("popupOverlay");
  if (overlay) overlay.classList.add("hidden");
}

function handleOverlayClick(event) {
  if (event.target.id === "popupOverlay") {
    closePopup();
  }
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePopup();
});

function sliderBg(val, min, max) {
  const pct = Math.min(100, Math.max(0, ((val - min) / (max - min)) * 100));
  return `background: linear-gradient(to right, #74508A 0%, #74508A ${pct}%, #EAE3F2 ${pct}%, #EAE3F2 100%)`;
}

function calculateCosts(plan = null) {
  if (!plan) {
    const extraGB = Math.max(0, state.dataGB - currentPlanRef.gb);
    const extraMin = Math.max(0, state.minutes - currentPlanRef.min);
    const extraSms = Math.max(0, state.sms - currentPlanRef.sms);
    const extrasCost =
      extraGB * currentPlanRef.extraGbRate +
      extraMin * currentPlanRef.extraMinRate +
      extraSms * currentPlanRef.extraSmsRate;

    return {
      extraGB,
      extraMin,
      extraSms,
      extrasCost,
      totalCost: currentPlanRef.baseCost + extrasCost,
    };
  }

  const extraGB = Math.max(0, state.dataGB - plan.gb);
  const extraMin = Math.max(0, state.minutes - plan.min);
  const extraSms = Math.max(0, state.sms - plan.sms);
  const extrasCost =
    extraGB * currentPlanRef.extraGbRate +
    extraMin * currentPlanRef.extraMinRate +
    extraSms * currentPlanRef.extraSmsRate;

  return {
    extraGB,
    extraMin,
    extraSms,
    extrasCost,
    totalCost: plan.price + extrasCost,
  };
}

function getRankedPlans() {
  if (state.dataGB > 20 && state.selectedPlanId === "flex20") {
    return [plans[1], plans[0], plans[2]];
  }
  return [...plans].sort((a, b) => {
    if (a.id === state.selectedPlanId) return -1;
    if (b.id === state.selectedPlanId) return 1;
    return 0;
  });
}

function updateChrome() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    const s = Number(btn.getAttribute("data-step"));
    btn.classList.toggle("active", s === state.step);
  });

  const backBtn = document.getElementById("backBtn");
  const stageBadge = document.getElementById("stageBadge");
  const breadcrumb = document.getElementById("topbarBreadcrumb");

  const titles = [
    "RECOMENDAÇÃO DE PLANOS MÓVEIS",
    "01 / O TEU PERFIL",
    "02 / ANÁLISE DE CONSUMO",
    "03 / RECOMENDAÇÃO DE PLANO",
    "04 / COMPARAR E ADERIR",
  ];

  backBtn.style.visibility = state.step === 0 ? "hidden" : "visible";
  breadcrumb.innerText = titles[state.step];
  stageBadge.innerText = state.step === 0 ? "VISÃO GERAL" : `ETAPA 0${state.step} / 04`;
}

function render() {
  updateChrome();
  const content = document.getElementById("appContent");

  if (state.step === 0) {
    content.innerHTML = `
      <div class="grid-2">
        <div>
          <p class="section-kicker">RECOMENDAÇÃO DE PLANOS MÓVEIS · ${state.userId}</p>
          <h1 class="hero-title">O plano certo para o teu consumo.</h1>
          <p class="page-sub">
            Descobre quanto pagarias de verdade e encontra um plano que acompanha a tua rotina.
          </p>

          <div style="display: flex; flex-direction: column; gap: 12px; max-width: 380px;">
            <button class="btn-primary" onclick="goTo(1)">
              <span>Analisar o meu consumo</span>
              <span>→</span>
            </button>
            <button class="btn-secondary" onclick="goTo(3)">
              <span>Recomendar direto via Qwen3.5 (${state.userId})</span>
              <span>→</span>
            </button>
          </div>
        </div>

        <div class="card-dark">
          <div style="display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; margin-bottom: 16px;">
            <span style="color: var(--lime-accent);">O TEU PERFIL DE CONSUMO</span>
            <span style="color: var(--plum-muted);">01 / 03</span>
          </div>

          <div class="chart-container">
            ${chartBars.map((b) => `<div class="chart-bar ${b.cls}" style="height: ${b.h}%"></div>`).join("")}
          </div>

          <div style="display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; margin-top: 14px;">
            <span style="color: var(--plum-muted);">DIA</span>
            <span style="color: var(--lime-accent);">NOITE</span>
          </div>
        </div>
      </div>

      <div class="card-tint" style="margin-top: 28px;">
        <p style="font-size: 11px; font-weight: 800; letter-spacing: 0.06em; margin-bottom: 4px;">DATASET ATIVO · ${state.userId} (+24495XXXX001)</p>
        <p style="font-size: 13px; color: #4E543D;">Africell Angola · Plano atual: ${currentPlanRef.name} · Gasto base: ${formatKz(currentPlanRef.baseCost)}.</p>
      </div>
    `;
    return;
  }

  if (state.step === 1) {
    const usageOptions = ["Redes sociais", "Streaming", "Roaming"];
    const timeOptions = ["Dia", "Noite", "Sem padrão"];

    content.innerHTML = `
      <div>
        <h1 class="page-title">Como usas o teu plano?</h1>
        <p class="page-sub">Perfil carregado para <strong>${state.userId}</strong> (${currentPlanRef.name}). Ajusta os valores se quiseres simular.</p>

        <div class="grid-equal">
          <div>
            <p class="section-kicker">01 / CONSUMO MENSAL</p>

            <div class="card-white slider-row">
              <div class="slider-header">
                <span>Dados móveis</span>
                <span id="lblGB" class="slider-val">${state.dataGB} GB</span>
              </div>
              <input type="range" min="0.1" max="35" step="0.1" value="${state.dataGB}"
                style="${sliderBg(state.dataGB, 0.1, 35)}"
                oninput="state.dataGB=Number(this.value); document.getElementById('lblGB').innerText=this.value+' GB'; this.style=sliderBg(this.value,0.1,35)"
                class="figma-slider" />
            </div>

            <div class="card-white slider-row">
              <div class="slider-header">
                <span>Minutos de voz</span>
                <span id="lblMin" class="slider-val">${state.minutes} min</span>
              </div>
              <input type="range" min="0" max="500" step="1" value="${state.minutes}"
                style="${sliderBg(state.minutes, 0, 500)}"
                oninput="state.minutes=Number(this.value); document.getElementById('lblMin').innerText=this.value+' min'; this.style=sliderBg(this.value,0,500)"
                class="figma-slider" />
            </div>

            <div class="card-white slider-row">
              <div class="slider-header">
                <span>Mensagens</span>
                <span id="lblSms" class="slider-val">${state.sms} SMS</span>
              </div>
              <input type="range" min="0" max="200" step="1" value="${state.sms}"
                style="${sliderBg(state.sms, 0, 200)}"
                oninput="state.sms=Number(this.value); document.getElementById('lblSms').innerText=this.value+' SMS'; this.style=sliderBg(this.value,0,200)"
                class="figma-slider" />
            </div>
          </div>

          <div>
            <p class="section-kicker">02 / TIPOS DE USO</p>
            <div class="chip-group">
              ${usageOptions.map((opt) => {
                const active = state.usageTypes.includes(opt);
                return `<button class="chip ${active ? "active" : ""}" onclick="toggleUsageType('${opt}')">${active ? "✓ " : ""}${opt}</button>`;
              }).join("")}
            </div>

            <p class="section-kicker">03 / HORÁRIO DE MAIOR USO</p>
            <div class="chip-group">
              ${timeOptions.map((opt) => {
                const active = state.peakTime === opt;
                return `<button class="chip ${active ? "active" : ""}" onclick="setPeakTime('${opt}')">${active ? "✓ " : ""}${opt}</button>`;
              }).join("")}
            </div>

            <p class="section-kicker">04 / ORÇAMENTO MÁXIMO</p>
            <div class="card-white">
              <div class="slider-header">
                <span>Limite por mês</span>
                <span id="lblBudget" class="slider-val">${formatKz(state.budget)}</span>
              </div>
              <input type="range" min="200" max="15000" step="100" value="${state.budget}"
                style="${sliderBg(state.budget, 200, 15000)}"
                oninput="state.budget=Number(this.value); document.getElementById('lblBudget').innerText=formatKz(this.value); this.style=sliderBg(this.value,200,15000)"
                class="figma-slider" />
            </div>
          </div>
        </div>
      </div>

      <div class="actions-footer">
        <span></span>
        <button class="btn-primary" onclick="goTo(2)">
          <span>Ver análise</span>
          <span>→</span>
        </button>
      </div>
    `;
    return;
  }

  if (state.step === 2) {
    const gbBarPct = Math.min(100, Math.round((state.dataGB / Math.max(1, currentPlanRef.gb * 1.5)) * 100));
    const gbLimitPct = Math.min(100, Math.round((currentPlanRef.gb / Math.max(1, currentPlanRef.gb * 1.5)) * 100));
    const minBarPct = Math.min(100, Math.round((state.minutes / 180) * 100));
    const minLimitPct = Math.min(100, Math.round((currentPlanRef.min / 180) * 100));
    const smsBarPct = Math.min(100, Math.round((state.sms / 60) * 100));
    const smsLimitPct = Math.min(100, Math.round((currentPlanRef.sms / 60) * 100));

    const patternHeadline =
      state.peakTime === "Noite"
        ? "Uso intenso de dados à noite"
        : state.peakTime === "Dia"
          ? "Uso concentrado durante o dia"
          : "Uso distribuído ao longo do dia";

    const hasOverages = state.dataGB > currentPlanRef.gb || state.minutes > currentPlanRef.min;

    content.innerHTML = `
      <div>
        <h1 class="page-title">O que o teu consumo revela</h1>
        <p class="page-sub">Resumo de <strong>${state.userId}</strong> (${currentPlanRef.name}).</p>

        <div class="grid-2">
          <div class="card-white">
            <h2 style="font-size: 18px; font-weight: 800; margin-bottom: 20px;">Consumo vs. plano atual</h2>

            <div class="comp-item">
              <div style="display: flex; justify-content: space-between; font-size: 13.5px; font-weight: 700;">
                <span>Dados móveis</span>
                <span style="color: var(--plum-mid);">${state.dataGB} GB</span>
              </div>
              <div class="comp-track">
                <div class="comp-fill" style="width: ${gbBarPct}%"></div>
                <div class="comp-marker" style="left: ${gbLimitPct}%"></div>
              </div>
              <p style="font-size: 12px; color: var(--text-muted);">Incluído no plano atual: ${currentPlanRef.gb} GB</p>
            </div>

            <div class="comp-item">
              <div style="display: flex; justify-content: space-between; font-size: 13.5px; font-weight: 700;">
                <span>Voz</span>
                <span style="color: var(--plum-mid);">${state.minutes} min</span>
              </div>
              <div class="comp-track">
                <div class="comp-fill" style="width: ${minBarPct}%"></div>
                <div class="comp-marker" style="left: ${minLimitPct}%"></div>
              </div>
              <p style="font-size: 12px; color: var(--text-muted);">Incluído no plano atual: ${currentPlanRef.min} min</p>
            </div>

            <div class="comp-item" style="margin-bottom: 0;">
              <div style="display: flex; justify-content: space-between; font-size: 13.5px; font-weight: 700;">
                <span>SMS</span>
                <span>${state.sms} SMS</span>
              </div>
              <div class="comp-track">
                <div class="comp-fill dark" style="width: ${smsBarPct}%"></div>
                <div class="comp-marker" style="left: ${smsLimitPct}%"></div>
              </div>
              <p style="font-size: 12px; color: var(--text-muted);">Incluído no plano atual: ${currentPlanRef.sms} SMS</p>
            </div>
          </div>

          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div class="card-lilac">
              <p class="section-kicker" style="margin-bottom: 6px;">↗ PADRÃO DETETADO</p>
              <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 8px;">${patternHeadline}</h3>
              <p style="font-size: 13.5px; color: #4A4252; line-height: 1.5;">
                ${hasOverages
                  ? "Os dados e as chamadas ultrapassam o que o teu plano atual inclui."
                  : "O teu consumo está dentro dos limites base, com margem para otimizar custos."}
              </p>
            </div>

            <div class="card-white" style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 14px; color: var(--text-muted); font-weight: 600;">Orçamento máximo</span>
              <span style="font-size: 18px; font-weight: 800;">${formatKz(state.budget)}/mês</span>
            </div>
          </div>
        </div>
      </div>

      <div class="actions-footer">
        <span></span>
        <button class="btn-primary" onclick="goTo(3)">
          <span>Ver recomendação</span>
          <span>→</span>
        </button>
      </div>
    `;
    return;
  }

  if (state.step === 3) {
    const ranked = getRankedPlans();
    const fallbackBest = ranked[0];
    const others = ranked.slice(1);
    const currentCalc = calculateCosts(null);

    const rec = state.apiRecommendation;
    const recommendedTitle = rec ? rec.recommended_plan : fallbackBest.name;
    const nextSpend = rec ? rec.estimated_next_month_spend_aoa : fallbackBest.price;
    const currentSpend = rec ? rec.current_spend_aoa : currentCalc.totalCost;
    const savings = rec
      ? rec.estimated_savings_aoa
      : Math.max(0, currentCalc.totalCost - fallbackBest.price);
    const strategyLabel = rec ? rec.savings_strategy : "fallback_local";
    const reasoningText = rec
      ? rec.reasoning
      : `${fallbackBest.gb} GB, ${fallbackBest.min} min e ${fallbackBest.sms} SMS ajustados ao perfil de ${state.userId}.`;

    content.innerHTML = `
      <div>
        <h1 class="page-title">O plano que mais compensa</h1>
        <p class="page-sub">Recomendação gerada via Qwen3.5 para <strong>${state.userId}</strong>.</p>

        ${state.apiLoading
          ? `<div class="card-lilac" style="margin-bottom: 18px;"><strong>A consultar Qwen3.5...</strong> A analisar o consumo de ${state.userId} na API FastAPI.</div>`
          : state.apiError
            ? `<div class="card-tint" style="margin-bottom: 18px;"><strong>Aviso da API:</strong> ${state.apiError} — a mostrar cálculo local de apoio.</div>`
            : ""}

        <div class="grid-2">
          <div class="card-dark">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
              <span style="background: var(--lime-accent); color: var(--plum-dark); padding: 5px 14px; border-radius: 999px; font-size: 11.5px; font-weight: 800;">${rec ? "Qwen3.5" : "Melhor escolha"}</span>
              <span style="font-size: 12px; color: #D6CCE0; font-weight: 600;">${strategyLabel}</span>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
              <h2 style="font-size: 26px; font-weight: 800;">${recommendedTitle}</h2>
              <p style="font-size: 22px; font-weight: 800;">${formatKz(nextSpend)}<span style="font-size: 13px; font-weight: 500; color: #D6CCE0;">/mês</span></p>
            </div>

            <div class="savings-banner">
              <p style="font-size: 20px; font-weight: 800;">Poupança estimada: ${formatKz(savings)}/mês</p>
              <p style="font-size: 12.5px; color: var(--text-muted); margin-top: 2px;">
                face aos ${formatKz(currentSpend)} no plano atual (${currentPlanRef.name})
              </p>
            </div>

            <ul class="check-list">
              <li><span class="tick">✓</span>${reasoningText}</li>
              <li><span class="tick">✓</span>Consumo registado: ${(state.dataGB * 1024).toFixed(1)} MB dados · ${state.minutes} min · ${state.sms} SMS.</li>
            </ul>
          </div>

          <div>
            <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 14px;">Outras opções</h3>
            ${others.map((plan) => `
              <button class="other-plan-btn" onclick="selectPlan('${plan.id}'); goTo(4)">
                <div>
                  <p style="font-weight: 800; font-size: 15px; margin-bottom: 4px;">${plan.name}</p>
                  <p style="font-size: 12.5px; color: var(--text-muted);">${plan.gb} GB · ${plan.min} min · ${plan.sms} SMS</p>
                </div>
                <span style="font-weight: 800; font-size: 15px;">${formatKz(plan.price)}</span>
              </button>
            `).join("")}
          </div>
        </div>
      </div>

      <div class="actions-footer">
        <button class="btn-secondary" onclick="fetchQwenRecommendation()">
          <span>Atualizar Qwen3.5</span>
        </button>
        <button class="btn-primary" onclick="goTo(4)">
          <span>Comparar planos</span>
          <span>→</span>
        </button>
      </div>
    `;
    return;
  }

  if (state.step === 4) {
    const planA = plans.find((p) => p.id === "flex20") || plans[0];
    const planB = plans.find((p) => p.id === "flex25") || plans[1];

    const currentCalc = calculateCosts(null);
    const calcA = calculateCosts(planA);
    const calcB = calculateCosts(planB);
    const chosen = plans.find((p) => p.id === state.selectedPlanId) || planA;

    content.innerHTML = `
      <div>
        <h1 class="page-title">Compara antes de aderir</h1>
        <p class="page-sub">Perfil <strong>${state.userId}</strong>${state.apiRecommendation ? ` · Recomendação Qwen3.5: <strong>${state.apiRecommendation.recommended_plan}</strong>` : ""}.</p>

        <div class="grid-2">
          <table class="compare-table">
            <thead>
              <tr>
                <th>Plano</th>
                <th>Atual</th>
                <th class="${state.selectedPlanId === planA.id ? "col-highlight" : ""}" style="cursor: pointer;" onclick="selectPlan('${planA.id}')">${planA.name}</th>
                <th class="${state.selectedPlanId === planB.id ? "col-highlight" : ""}" style="cursor: pointer;" onclick="selectPlan('${planB.id}')">${planB.name}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Dados</td>
                <td>${currentPlanRef.gb} GB</td>
                <td class="${state.selectedPlanId === planA.id ? "col-highlight" : ""}">${planA.gb} GB</td>
                <td class="${state.selectedPlanId === planB.id ? "col-highlight" : ""}">${planB.gb} GB</td>
              </tr>
              <tr>
                <td>Voz</td>
                <td>${currentPlanRef.min} min</td>
                <td class="${state.selectedPlanId === planA.id ? "col-highlight" : ""}">${planA.min} min</td>
                <td class="${state.selectedPlanId === planB.id ? "col-highlight" : ""}">${planB.min} min</td>
              </tr>
              <tr>
                <td>SMS</td>
                <td>${currentPlanRef.sms}</td>
                <td class="${state.selectedPlanId === planA.id ? "col-highlight" : ""}">${planA.sms}</td>
                <td class="${state.selectedPlanId === planB.id ? "col-highlight" : ""}">${planB.sms}</td>
              </tr>
              <tr>
                <td>Preço base</td>
                <td>${formatKz(currentPlanRef.baseCost)}</td>
                <td class="${state.selectedPlanId === planA.id ? "col-highlight" : ""}">${formatKz(planA.price)}</td>
                <td class="${state.selectedPlanId === planB.id ? "col-highlight" : ""}">${formatKz(planB.price)}</td>
              </tr>
              <tr>
                <td>Excedentes</td>
                <td>${formatKz(currentCalc.extrasCost)}</td>
                <td class="${state.selectedPlanId === planA.id ? "col-highlight" : ""}">${formatKz(calcA.extrasCost)}</td>
                <td class="${state.selectedPlanId === planB.id ? "col-highlight" : ""}">${formatKz(calcB.extrasCost)}</td>
              </tr>
              <tr>
                <td>Custo real</td>
                <td>${formatKz(currentCalc.totalCost)}</td>
                <td class="${state.selectedPlanId === planA.id ? "col-highlight" : ""}">${formatKz(calcA.totalCost)}</td>
                <td class="${state.selectedPlanId === planB.id ? "col-highlight" : ""}">${formatKz(calcB.totalCost)}</td>
              </tr>
            </tbody>
          </table>

          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div class="card-lilac">
              <p class="section-kicker" style="margin-bottom: 6px;">ANÁLISE QWEN3.5</p>
              <h3 style="font-size: 15.5px; font-weight: 800; margin-bottom: 8px;">${state.apiRecommendation ? state.apiRecommendation.recommended_plan : chosen.name}</h3>
              <p style="font-size: 13px; color: #4A4252; line-height: 1.5;">
                ${state.apiRecommendation ? state.apiRecommendation.reasoning : "Seleciona um plano para simular a adesão."}
              </p>
            </div>

            <div class="card-white">
              <p class="section-kicker">SELECIONAR PLANO PARA ADERIR</p>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                ${[planA, planB].map((p) => `
                  <button class="plan-selector-pill ${state.selectedPlanId === p.id ? "selected" : ""}" onclick="selectPlan('${p.id}')">
                    <span style="display: block;">${p.name}</span>
                    <span style="font-size: 11.5px; color: var(--text-muted); font-weight: 600;">${formatKz(p.price)}/mês</span>
                  </button>
                `).join("")}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="actions-footer">
        <span style="font-size: 13.5px; color: var(--text-muted);">
          Plano selecionado: <strong style="color: var(--plum-dark);">${chosen.name} · ${formatKz(chosen.price)}/mês</strong>
        </span>
        <button class="btn-primary" style="min-width: 240px;" onclick="openPopup()">
          <span>Aderir</span>
          <span>→</span>
        </button>
      </div>
    `;
  }
}

render();
