import mongoose from 'mongoose';
import slugify from 'slugify';

const articleSchema = new mongoose.Schema(
  {
    titleEnglish: { type: String, required: true, trim: true },
    titleHindi: { type: String, default: '', trim: true },
    slug: { type: String, unique: true, index: true },
    summaryEnglish: { type: String, default: '', trim: true },
    summaryHindi: { type: String, default: '', trim: true },
    contentEnglish: { type: String, default: '' },
    contentHindi: { type: String, default: '' },
    primerPoints: [{ type: String }],
    category: {
      type: String,
      required: true,
      index: true
    },
    state: {
      type: String,
      enum: ['Jharkhand', 'Bihar', 'National', 'International', 'Other'],
      default: 'National',
      index: true
    },
    subRegion: { type: String, default: 'General' },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    authorName: { type: String, required: true },
    authorRole: { type: String, default: 'Staff Correspondent' },
    image: { type: String, required: true },
    imageCaption: { type: String, default: '' },
    isFeatured: { type: Boolean, default: false, index: true },
    isBreaking: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ['Draft', 'Pending', 'Published', 'Archived'],
      default: 'Published',
      index: true
    },
    views: { type: Number, default: 0 },
    readTime: { type: String, default: '3 min read' },
    publishedAt: { type: Date, default: Date.now, index: true }
  },
  { timestamps: true }
);

// Auto-generate unique slug
articleSchema.pre('validate', function (next) {
  if (this.titleEnglish && !this.slug) {
    this.slug = slugify(this.titleEnglish, { lower: true, strict: true }) + '-' + Date.now().toString().slice(-4);
  }
  next();
});

// Full-text index for search queries
articleSchema.index({
  titleEnglish: 'text',
  titleHindi: 'text',
  summaryEnglish: 'text',
  summaryHindi: 'text'
});

export default mongoose.model('Article', articleSchema);