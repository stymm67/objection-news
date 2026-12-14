import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    content: { type: String, required: true, trim: true },
    isApproved: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model('Comment', commentSchema);