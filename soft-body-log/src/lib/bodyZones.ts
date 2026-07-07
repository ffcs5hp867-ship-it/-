export type BodyZone = {
  code: string;
  label: string;
  group: "头颈" | "上肢" | "躯干" | "下肢" | "深部";
};

export const bodyZones: BodyZone[] = [
  { code: "H1", label: "头部", group: "头颈" },
  { code: "H2", label: "太阳穴", group: "头颈" },
  { code: "H3", label: "后脑", group: "头颈" },
  { code: "H4", label: "颈部", group: "头颈" },
  { code: "U1", label: "肩膀", group: "上肢" },
  { code: "U2", label: "手臂", group: "上肢" },
  { code: "U3", label: "手腕", group: "上肢" },
  { code: "U4", label: "手指", group: "上肢" },
  { code: "T1", label: "胸部", group: "躯干" },
  { code: "T2", label: "上腹", group: "躯干" },
  { code: "T3", label: "中腹", group: "躯干" },
  { code: "T4", label: "下腹", group: "躯干" },
  { code: "T4L", label: "左下腹", group: "躯干" },
  { code: "T4R", label: "右下腹", group: "躯干" },
  { code: "T5", label: "腰部", group: "躯干" },
  { code: "T6", label: "骶骨", group: "躯干" },
  { code: "L1", label: "髋部", group: "下肢" },
  { code: "L2", label: "大腿", group: "下肢" },
  { code: "L3", label: "膝盖", group: "下肢" },
  { code: "L4", label: "小腿", group: "下肢" },
  { code: "L5", label: "脚踝", group: "下肢" },
  { code: "L6", label: "足部", group: "下肢" },
  { code: "D1", label: "盆腔深部", group: "深部" },
  { code: "D2", label: "全身酸痛", group: "深部" },
  { code: "D3", label: "不明确", group: "深部" }
];

export const zoneLabel = (code: string) =>
  bodyZones.find((zone) => zone.code === code)?.label ?? code;
