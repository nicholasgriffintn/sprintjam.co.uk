import { z } from "zod";

const roomCredentialsSchema = z.object({
  roomKey: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(100),
  sessionToken: z.string().min(1).max(256),
});

const ticketCreateSchema = z.object({
  ticketId: z.string().trim().min(1).max(200).optional(),
  title: z.string().max(500).optional(),
  description: z.string().max(10000).optional(),
});

const ticketUpdateStatusSchema = z.enum(["pending", "blocked", "completed"]);

const ticketUpdateSchema = z
  .object({
    ticketId: z.string().trim().min(1).max(200).optional(),
    title: z.string().max(500).optional(),
    description: z.string().max(10000).optional(),
    status: ticketUpdateStatusSchema.optional(),
    outcome: z.string().max(10000).optional(),
    ordinal: z.number().int().positive().optional(),
  })
  .refine((updates) => Object.keys(updates).length > 0);

const structuredVoteSchema = z.object({
  criteriaScores: z.record(z.string(), z.number().finite()),
});

export const createRoomInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  passcode: z.string().max(256).optional(),
});

export const joinRoomInputSchema = z.object({
  roomKey: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(100),
  passcode: z.string().max(256).optional(),
});

export const mcpRoomActionSchema = z.discriminatedUnion("action", [
  roomCredentialsSchema.extend({ action: z.literal("get_room_state") }),
  roomCredentialsSchema.extend({
    action: z.literal("add_ticket"),
    ticket: ticketCreateSchema,
  }),
  roomCredentialsSchema.extend({
    action: z.literal("update_ticket"),
    ticketId: z.number().int().positive(),
    updates: ticketUpdateSchema,
  }),
  roomCredentialsSchema.extend({
    action: z.literal("delete_ticket"),
    ticketId: z.number().int().positive(),
  }),
  roomCredentialsSchema.extend({
    action: z.literal("select_ticket"),
    ticketId: z.number().int().positive(),
  }),
  roomCredentialsSchema.extend({
    action: z.literal("cast_vote"),
    vote: z.union([
      z.string().max(100),
      z.number().finite(),
      structuredVoteSchema,
    ]),
  }),
  roomCredentialsSchema.extend({ action: z.literal("reveal_votes") }),
  roomCredentialsSchema.extend({ action: z.literal("reset_votes") }),
]);

export const roomCredentialsInputSchema = roomCredentialsSchema;
export const addTicketInputSchema = roomCredentialsSchema.extend({
  ticket: ticketCreateSchema,
});
export const updateTicketInputSchema = roomCredentialsSchema.extend({
  ticketId: z.number().int().positive(),
  updates: ticketUpdateSchema,
});
export const ticketIdInputSchema = roomCredentialsSchema.extend({
  ticketId: z.number().int().positive(),
});
export const castVoteInputSchema = roomCredentialsSchema.extend({
  vote: z.union([
    z.string().max(100),
    z.number().finite(),
    structuredVoteSchema,
  ]),
});

export type McpRoomAction = z.infer<typeof mcpRoomActionSchema>;
