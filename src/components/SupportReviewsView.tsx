import React, { useEffect, useRef, useState } from 'react';
import { Star, MessageSquareWarning, Camera, X, Trash2 } from 'lucide-react';
import { TranslationStrings } from '../data/i18n';
import {
  BookingRecord,
  ComplaintCategory,
  ComplaintRecord,
  ComplaintStatus,
  ReviewRecord,
  ServiceMode,
} from '../types';
import { compressImageFile } from '../utils/image';

interface SupportReviewsViewProps {
  t: TranslationStrings;
  role: ServiceMode;
  userName: string;
  userEmail: string;
  bookings: BookingRecord[];
  reviews: ReviewRecord[];
  complaints: ComplaintRecord[];
  defaultInvoiceRef: string;
  onClearDefaultInvoiceRef: () => void;
  onAddReview: (review: Omit<ReviewRecord, 'id' | 'createdAt'>) => void;
  onDeleteReview: (id: string) => void;
  onAddComplaint: (complaint: Omit<ComplaintRecord, 'id' | 'ticketNo' | 'status' | 'createdAt' | 'updatedAt'>) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Late Arrival',
  'Quality Issue',
  'Billing & Refund',
  'Crew Behavior',
  'Other',
];

const STATUS_LABEL_CLASS: Record<ComplaintStatus, string> = {
  open: 'text-red-700 dark:text-red-400',
  in_review: 'text-amber-700 dark:text-amber-400',
  resolved: 'text-emerald-700 dark:text-emerald-400',
};

export function SupportReviewsView({
  t,
  role,
  userName,
  userEmail,
  bookings,
  reviews,
  complaints,
  defaultInvoiceRef,
  onClearDefaultInvoiceRef,
  onAddReview,
  onDeleteReview,
  onAddComplaint,
  onNotify,
}: SupportReviewsViewProps) {
  const [activeTab, setActiveTab] = useState<'reviews' | 'complaints'>('reviews');

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewRef, setReviewRef] = useState(bookings[0]?.invoiceNo || '');
  const [reviewTarget, setReviewTarget] = useState(bookings[0]?.packageName || 'SK Events Pariwar Service');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewPhoto, setReviewPhoto] = useState('');
  const reviewPhotoRef = useRef<HTMLInputElement>(null);

  // Complaint state
  const [compRef, setCompRef] = useState(bookings[0]?.invoiceNo || '');
  const [compCategory, setCompCategory] = useState<ComplaintCategory>('Quality Issue');
  const [compPriority, setCompPriority] = useState<'normal' | 'high'>('normal');
  const [compDesc, setCompDesc] = useState('');
  const [compPhoto, setCompPhoto] = useState('');
  const compPhotoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (defaultInvoiceRef) {
      setReviewRef(defaultInvoiceRef);
      setCompRef(defaultInvoiceRef);
      const matched = bookings.find((b) => b.invoiceNo === defaultInvoiceRef);
      if (matched) setReviewTarget(matched.packageName);
      setActiveTab('reviews');
      onClearDefaultInvoiceRef();
    }
  }, [defaultInvoiceRef, bookings, onClearDefaultInvoiceRef]);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '—';

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file);
      setter(url);
      onNotify('success', 'Photo attached.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      onNotify('error', 'Please write a short review before submitting.');
      return;
    }
    onAddReview({
      authorName: userName || userEmail.split('@')[0] || 'Member',
      authorRole: role,
      targetName: reviewTarget.trim() || 'SK Events Pariwar',
      bookingRef: reviewRef.trim() || 'GENERAL',
      rating,
      comment: reviewComment.trim(),
      photoUrl: reviewPhoto || undefined,
    });
    setReviewComment('');
    setReviewPhoto('');
    setRating(5);
  };

  const handleComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compDesc.trim()) {
      onNotify('error', 'Please describe your complaint or issue.');
      return;
    }
    onAddComplaint({
      authorName: userName || userEmail.split('@')[0] || 'Member',
      authorEmail: userEmail,
      bookingRef: compRef.trim() || 'GENERAL',
      category: compCategory,
      priority: compPriority,
      description: compDesc.trim(),
      photoUrl: compPhoto || undefined,
    });
    setCompDesc('');
    setCompPhoto('');
    setCompPriority('normal');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
            {t.navReviews}
          </h1>
          <p className="text-sm text-[#6E675C] dark:text-[#A39E93] mt-1 tabular-nums">
            Average Rating: {avgRating} / 5 ({reviews.length} reviews) · {complaints.length} ticket(s)
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFECE3] dark:bg-[#19181E]">
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'reviews'
                ? 'bg-white dark:bg-[#2A2832] text-[#171614] dark:text-[#F4F2EC] shadow-xs'
                : 'text-[#6E675C] dark:text-[#A39E93]'
            }`}
          >
            <Star className="w-3.5 h-3.5 text-[#B88C1E] dark:text-[#E3C15B]" />
            <span>Ratings ({reviews.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('complaints')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'complaints'
                ? 'bg-white dark:bg-[#2A2832] text-[#171614] dark:text-[#F4F2EC] shadow-xs'
                : 'text-[#6E675C] dark:text-[#A39E93]'
            }`}
          >
            <MessageSquareWarning className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
            <span>Complaints ({complaints.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'reviews' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleReviewSubmit}
            className="lg:col-span-5 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
              Submit a Rating &amp; Review
            </h2>

            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-2">
                Your Rating
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1.5 rounded-lg hover:bg-[#FCF8EB] dark:hover:bg-[#221D11] transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
                    aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating
                          ? 'fill-[#D5AA36] text-[#D5AA36]'
                          : 'text-[#C8C0AE] dark:text-white/20'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 font-mono text-sm font-semibold text-[#956D15] dark:text-[#E3C15B] tabular-nums">
                  {rating}/5
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                Booking Reference
              </label>
              <select
                value={reviewRef}
                onChange={(e) => {
                  const val = e.target.value;
                  setReviewRef(val);
                  const found = bookings.find((b) => b.invoiceNo === val);
                  if (found) setReviewTarget(found.packageName);
                }}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] min-h-[44px]"
              >
                <option value="GENERAL">General Service Review</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.invoiceNo}>
                    {b.invoiceNo} · {b.packageName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                Service / Setup Name
              </label>
              <input
                type="text"
                value={reviewTarget}
                onChange={(e) => setReviewTarget(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                Your Experience
              </label>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="How was the tent setup, sound clarity, timing, and crew behavior?"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] resize-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <input
                ref={reviewPhotoRef}
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoUpload(e, setReviewPhoto)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => reviewPhotoRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-[#D5AA36]/40 text-[#725013] dark:text-[#EED992]"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{reviewPhoto ? 'Change Photo' : 'Attach Event Photo'}</span>
              </button>
              {reviewPhoto && (
                <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-[#D8CEB3]">
                  <img src={reviewPhoto} alt="Review upload" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setReviewPhoto('')}
                    className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                    aria-label="Remove photo"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-5 py-3 min-h-[46px]"
            >
              Submit Rating
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {reviews.length === 0 ? (
              <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-10 text-center">
                <Star className="w-8 h-8 text-[#B88C1E] mx-auto mb-2 opacity-60" />
                <p className="text-sm text-[#6E675C] dark:text-[#A39E93]">
                  No reviews yet. Share your first rating after an event.
                </p>
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-3.5 h-3.5 ${
                              n <= rev.rating
                                ? 'fill-[#D5AA36] text-[#D5AA36]'
                                : 'text-[#D0C8B6] dark:text-white/20'
                            }`}
                          />
                        ))}
                        <span className="ml-1.5 font-mono text-xs font-semibold tabular-nums">
                          {rev.rating}.0
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#171614] dark:text-[#F4F2EC]">
                        {rev.targetName}
                      </h3>
                      <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">
                        {rev.authorName} ({rev.authorRole === 'take' ? 'Customer' : 'Partner'}) · {rev.bookingRef} · {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteReview(rev.id)}
                      className="p-2 text-[#6E675C] hover:text-red-600 dark:hover:text-red-400"
                      aria-label="Delete review"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-sm text-[#3C3832] dark:text-[#D5D1C8] leading-relaxed">
                    {rev.comment}
                  </p>
                  {rev.photoUrl && (
                    <img
                      src={rev.photoUrl}
                      alt="Event review"
                      className="w-32 h-24 object-cover rounded-lg border border-[#E5DEC9] dark:border-white/15"
                    />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleComplaintSubmit}
            className="lg:col-span-5 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
              Register a Complaint / Issue
            </h2>

            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                Related Booking
              </label>
              <select
                value={compRef}
                onChange={(e) => setCompRef(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] min-h-[44px]"
              >
                <option value="GENERAL">General / App Issue</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.invoiceNo}>
                    {b.invoiceNo} · {b.packageName}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                  Category
                </label>
                <select
                  value={compCategory}
                  onChange={(e) => setCompCategory(e.target.value as ComplaintCategory)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] min-h-[44px]"
                >
                  {COMPLAINT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                  Priority
                </label>
                <select
                  value={compPriority}
                  onChange={(e) => setCompPriority(e.target.value as 'normal' | 'high')}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] min-h-[44px]"
                >
                  <option value="normal">Normal</option>
                  <option value="high">Urgent / High</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                Complaint Details
              </label>
              <textarea
                rows={4}
                required
                value={compDesc}
                onChange={(e) => setCompDesc(e.target.value)}
                placeholder="Explain the issue clearly so the SK Events Pariwar admin team can resolve it quickly..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] resize-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <input
                ref={compPhotoRef}
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoUpload(e, setCompPhoto)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => compPhotoRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-[#D5AA36]/40 text-[#725013] dark:text-[#EED992]"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{compPhoto ? 'Change Proof Photo' : 'Attach Proof Photo'}</span>
              </button>
              {compPhoto && (
                <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-[#D8CEB3]">
                  <img src={compPhoto} alt="Complaint proof" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setCompPhoto('')}
                    className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                    aria-label="Remove photo"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-5 py-3 min-h-[46px]"
            >
              Submit Complaint Ticket
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {complaints.length === 0 ? (
              <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-10 text-center">
                <MessageSquareWarning className="w-8 h-8 text-[#B88C1E] mx-auto mb-2 opacity-60" />
                <p className="text-sm text-[#6E675C] dark:text-[#A39E93]">
                  No complaints registered. Use the form to report an issue with photo evidence.
                </p>
              </div>
            ) : (
              complaints.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <div className="flex flex-wrap items-center gap-2 text-[#6E675C] dark:text-[#A39E93]">
                      <span className="font-mono font-semibold text-[#171614] dark:text-[#F4F2EC]">
                        {c.ticketNo}
                      </span>
                      <span>·</span>
                      <span>{c.category}</span>
                      <span>·</span>
                      <span>{c.bookingRef}</span>
                      {c.priority === 'high' && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-red-700 dark:text-red-400">Urgent</span>
                        </>
                      )}
                    </div>
                    <span className={`font-semibold capitalize ${STATUS_LABEL_CLASS[c.status]}`}>
                      {c.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-[#3C3832] dark:text-[#D5D1C8] leading-relaxed">
                    {c.description}
                  </p>
                  {c.photoUrl && (
                    <img
                      src={c.photoUrl}
                      alt="Complaint evidence"
                      className="w-32 h-24 object-cover rounded-lg border border-[#E5DEC9] dark:border-white/15"
                    />
                  )}
                  {c.adminReply && (
                    <div className="rounded-lg bg-[#FCF8EB] dark:bg-[#1D1910] border border-[#E5DEC9] dark:border-[#D5AA36]/30 p-3 text-xs text-[#725013] dark:text-[#EED992]">
                      <span className="font-semibold">Admin Reply: </span>
                      <span>{c.adminReply}</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
