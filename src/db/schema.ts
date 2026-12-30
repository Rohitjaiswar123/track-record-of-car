import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  phone: text("phone").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const otpRequests = pgTable(
  "otp_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    phone: text("phone").notNull(),
    twoFactorSessionId: text("two_factor_session_id").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    verified: boolean("verified").default(false).notNull(),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("otp_requests_phone_idx").on(table.phone)]
);

export const vehicleRecords = pgTable(
  "vehicle_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    personName: text("person_name").notNull(),
    phone: text("phone").notNull(),
    vehicleType: text("vehicle_type").notNull(), // 'car' | 'bike'
    vehicleNumber: text("vehicle_number").notNull(),
    photoPath: text("photo_path"),
    details: text("details"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("vehicle_records_user_id_idx").on(table.userId),
    index("vehicle_records_vehicle_number_idx").on(table.vehicleNumber),
    index("vehicle_records_phone_idx").on(table.phone),
  ]
);

export type User = typeof users.$inferSelect;
export type VehicleRecord = typeof vehicleRecords.$inferSelect;
