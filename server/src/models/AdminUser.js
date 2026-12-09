import mongoose from 'mongoose';

const adminUserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    name: {
      type: String,
      default: 'Platform Admin',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

adminUserSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

const AdminUser = mongoose.model('AdminUser', adminUserSchema);

export default AdminUser;
