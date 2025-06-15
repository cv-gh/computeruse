export interface VM {
  name: string;
  ip_address: string;
  port: number;
  in_use: boolean;
  used_by?: string;
  desc?: string;
}