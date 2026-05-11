import mongoose, { Schema, Model, InferSchemaType } from "mongoose";

const OrderSchema = new Schema(
  {
    from: {
      type: String,
      enum: ["فارما", "سينا", "شركتها", "didn't find"],
      required: true,
    },
    orderedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false }
);

const PriceEntrySchema = new Schema(
  {
    ex: { type: String, default: "" },
    cod: { type: String, required: true, index: true },
    name: { type: String, default: "", index: true },
    ord: { type: Number, default: null },
    supplier: { type: String, default: "" },
    main: { type: Number, default: null },
    day55: { type: Number, default: null },
    branches: { type: Number, default: null },   // renamed from "roe"
    day120: { type: Number, default: null },

    batchDate: { type: Date, required: true, index: true }, // start of day
    uploadedAt: { type: Date, required: true, default: Date.now },

    order: { type: OrderSchema, default: null },
  },
  { timestamps: true }
);

PriceEntrySchema.index({ batchDate: -1, cod: 1 });
PriceEntrySchema.index({ name: "text" });

export type PriceEntryDoc = InferSchemaType<typeof PriceEntrySchema> & {
  _id: mongoose.Types.ObjectId;
};

export const PriceEntry: Model<PriceEntryDoc> =
  (mongoose.models.PriceEntry as Model<PriceEntryDoc>) ||
  mongoose.model<PriceEntryDoc>("PriceEntry", PriceEntrySchema);
