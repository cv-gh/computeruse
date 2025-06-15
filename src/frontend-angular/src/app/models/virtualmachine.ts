export interface VirtualMachine {
  name: string;
  ip_address: string;
  port: number;
  in_use: boolean;
  used_by?: string | null;
  desc: string | null;
}