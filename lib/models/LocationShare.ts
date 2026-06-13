import mongoose, { Schema, Document } from 'mongoose'

export interface ILocationShareDoc extends Document {
  userId: mongoose.Types.ObjectId
  token: string
  lat: number | null
  lng: number | null
  lastUpdated: Date | null
  expiresAt: Date
  active: boolean
}

const LocationShareSchema = new Schema<ILocationShareDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    token: { type: String, required: true, unique: true, index: true },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    lastUpdated: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
)

// Auto-expire docs at expiresAt (TTL index)
LocationShareSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export default mongoose.models.LocationShare ||
  mongoose.model<ILocationShareDoc>('LocationShare', LocationShareSchema)
