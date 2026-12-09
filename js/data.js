const API_BASE_URL = "http://127.0.0.1:8000";

const AFRICELL_DATASET_AFR_AO_1001 = {
  operator: "Africell Angola",
  country: "AO",
  currency: "AOA",
  period: "2026-11",
  record_count: 1,
  users: [
    {
      user_id: "AFR-AO-1001",
      msisdn_masked: "+24495XXXX001",
      plan_name: "Socializa 500MB/7D",
      plan_type: "prepaid_bundle",
      data_allocated_mb: 500,
      data_used_mb: 342.5,
      data_remaining_mb: 157.5,
      voice_minutes_used: 18,
      sms_sent: 9,
      network_tech_primary: "4G",
      spend_aoa: 200,
      status: "active",
    },
  ],
};

function formatKz(num) {
  return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " Kz";
}

const currentPlanRef = {
  name: "Socializa 500MB/7D",
  gb: 0.5,
  min: 18,
  sms: 9,
  baseCost: 200,
  extraGbRate: 300,
  extraMinRate: 10,
  extraSmsRate: 5,
};

const plans = [
  {
    id: "flex20",
    name: "Flex 20",
    price: 5900,
    gb: 20,
    min: 150,
    sms: 50,
    match: 96,
  },
  {
    id: "flex25",
    name: "Flex 25",
    price: 6900,
    gb: 25,
    min: 200,
    sms: 100,
    match: 91,
  },
  {
    id: "flex18",
    name: "Flex 18",
    price: 6200,
    gb: 18,
    min: 150,
    sms: 50,
    match: 88,
  },
];

const chartBars = [
  { h: 26, cls: "bar-purple" },
  { h: 38, cls: "bar-purple" },
  { h: 30, cls: "bar-purple" },
  { h: 48, cls: "bar-purple" },
  { h: 58, cls: "bar-purple" },
  { h: 74, cls: "bar-lilac" },
  { h: 86, cls: "bar-lilac" },
  { h: 66, cls: "bar-lilac" },
  { h: 94, cls: "bar-lilac" },
  { h: 78, cls: "bar-lime" },
  { h: 100, cls: "bar-lime" },
  { h: 88, cls: "bar-lime" },
  { h: 68, cls: "bar-lime" },
];
