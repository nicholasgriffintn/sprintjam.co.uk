import { z } from "zod";

const roomKeySchema = z.object({
  roomKey: z.string().trim().min(1).max(100),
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
  name: z.string().trim().min(1).max(100).optional(),
  passcode: z.string().max(256).optional(),
});

export const joinRoomInputSchema = z.object({
  roomKey: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(100).optional(),
  passcode: z.string().max(256).optional(),
});

export const mcpRoomActionSchema = z.discriminatedUnion("action", [
  roomKeySchema.extend({
    workspaceUserId: z.number().int().positive(),
    action: z.literal("get_room_state"),
  }),
  roomKeySchema.extend({
    workspaceUserId: z.number().int().positive(),
    action: z.literal("add_ticket"),
    ticket: ticketCreateSchema,
  }),
  roomKeySchema.extend({
    workspaceUserId: z.number().int().positive(),
    action: z.literal("update_ticket"),
    ticketId: z.number().int().positive(),
    updates: ticketUpdateSchema,
  }),
  roomKeySchema.extend({
    workspaceUserId: z.number().int().positive(),
    action: z.literal("delete_ticket"),
    ticketId: z.number().int().positive(),
  }),
  roomKeySchema.extend({
    workspaceUserId: z.number().int().positive(),
    action: z.literal("select_ticket"),
    ticketId: z.number().int().positive(),
  }),
  roomKeySchema.extend({
    workspaceUserId: z.number().int().positive(),
    action: z.literal("cast_vote"),
    vote: z.union([
      z.string().max(100),
      z.number().finite(),
      structuredVoteSchema,
    ]),
  }),
  roomKeySchema.extend({
    workspaceUserId: z.number().int().positive(),
    action: z.literal("reveal_votes"),
  }),
  roomKeySchema.extend({
    workspaceUserId: z.number().int().positive(),
    action: z.literal("reset_votes"),
  }),
]);

export const roomKeyInputSchema = roomKeySchema;
export const addTicketInputSchema = roomKeySchema.extend({
  ticket: ticketCreateSchema,
});
export const updateTicketInputSchema = roomKeySchema.extend({
  ticketId: z.number().int().positive(),
  updates: ticketUpdateSchema,
});
export const ticketIdInputSchema = roomKeySchema.extend({
  ticketId: z.number().int().positive(),
});
export const castVoteInputSchema = roomKeySchema.extend({
  vote: z.union([
    z.string().max(100),
    z.number().finite(),
    structuredVoteSchema,
  ]),
});

export type McpRoomAction = z.infer<typeof mcpRoomActionSchema>;
