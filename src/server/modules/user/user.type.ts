import { z } from "zod";

export const userRoleSchema = z.enum(["member", "admin"]);

export const upsertUserInputSchema = z.object({
  telegramId: z.number().int().positive(),
  firstName: z.string().trim().min(1).max(120),
  lastName: z.string().trim().max(120).optional(),
  username: z.string().trim().max(64).optional(),
  photoUrl: z.url().optional(),
});

export type UserRole = z.infer<typeof userRoleSchema>;
export type UpsertUserInput = z.infer<typeof upsertUserInputSchema>;

export type UserProfile = {
  id: string;
  telegramId: number;
  firstName: string;
  lastName: string | null;
  username: string | null;
  photoUrl: string | null;
  role: UserRole;
  createdAt: string;
};
