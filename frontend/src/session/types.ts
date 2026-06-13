export type TableColumn = {
  key: string;
  label: string;
  type: "text" | "number" | "time";
};

export type Session = {
    cellBg?: Record<string, string>; // key: "rowIndex:colKey" -> "#RRGGBB"
    


  id: string;
  rowId: string;
  templateKey: string;
  columns: TableColumn[];
  items: Record<string, any>[];
  note?: string;
  updatedAt?: string; 
};
