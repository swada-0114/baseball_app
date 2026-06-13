import type { TableColumn } from "./types";

type Template = {
  label: string;
  columns: TableColumn[];
  defaultRows?: number;
};


export const SESSION_TEMPLATES: Record<string, Template> = {
  WEIGHT: {
    label: "ウエイト",
    defaultRows: 5,
    columns: [
      { key: "set", label: "セット", type: "number" },
      { key: "weight", label: "重量(kg)", type: "number" },
      { key: "reps", label: "回数", type: "number" },
      { key: "rpe", label: "RPE", type: "number" },
      { key: "note", label: "メモ", type: "text" },
    ],
  },

  RUN_INTERVAL: {
    label: "ラン",
    defaultRows: 5,
    columns: [
      { key: "rep", label: "本数", type: "number" },
      { key: "distance", label: "距離(m)", type: "number" },
      { key: "time", label: "タイム", type: "time" },
      { key: "rest", label: "レスト", type: "time" },
    ],
  },
  

EXCEL: {
  label: "表",
  defaultRows: 8,
  columns: [
    { key: "c1", label: "", type: "text" },
    { key: "c2", label: "", type: "text" },
    { key: "c3", label: "", type: "text" },
    { key: "c4", label: "", type: "text" },
  ],
},


};
