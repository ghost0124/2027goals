import { User } from "./user";

export interface Goal {
  id: string;
  goal: string;
  user_id: string;
  user?: User;
  completed: boolean;
  position: number;
}