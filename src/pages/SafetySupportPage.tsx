import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, PhoneCall, ShieldAlert, ShieldCheck } from 'lucide-react';
import { api } from '../services/api.ts';
import type { ComplaintItem, UserProfile } from '../types/duo.ts';

interface SafetySupportPageProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
}

export function SafetySupportPage({ user, onUserUpdated }: SafetySupportPageProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [emergencyName, setEmergencyName] = useState(user.emergencyContactName);
  const [emergencyPhone, setEmergencyPhone] = useState(user.emergencyContactPhone);
  const [savingContact, setSavingContact] = useState(false);
  const [contactMsg, setContactMsg] = useState<string | null>(null);
  const [contactErr, setContactErr] = useState<string | null>(null);

  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [loadingComplaints, setLoadingComplaints] = useState(true);
  const [category, setCategory] = useState('Safety');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportMsg, setReportMsg] = useState<string | null>(null);
  const [reportErr, setReportErr] = useState<string | null>(null);

  const loadComplaints = useCallback(async () => {
    setLoadingComplaints(true);
    try {
      const res = await api.getComplaints();
      setComplaints(res.complaints);
    } catch {
      // Handled gracefully
    } finally {
      setLoadingComplaints(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleSaveEmergency = async (e: FormEvent) => {
    e.preventDefault();
    setSavingContact(true);
    setContactMsg(null);
    setContactErr(null);
    try {
      const res = await api.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        emergencyContactName: emergencyName.trim(),
        emergencyContactPhone: emergencyPhone.trim(),
      });
      onUserUpdated(res.user);
      setContactMsg('Profile and emergency contact details saved.');
    } catch (err) {
      setContactErr(err instanceof Error ? err.message : 'Failed to update contact details.');
    } finally {
      setSavingContact(false);
    }
  };

  const handleSubmitComplaint = async (e: FormEvent) => {
    e.preventDefault();
    setReportMsg(null);
    setReportErr(null);

    if (subject.trim().length < 4 || description.trim().length < 10) {
      setReportErr('Please provide a clear subject (min 4 chars) and description (min 10 chars).');
      return;
    }

    setSubmittingReport(true);
    try {
      await api.createComplaint({
        category,
        subject: subject.trim(),
        description: description.trim(),
      });
      setSubject('');
      setDescription('');
      setReportMsg('Your report has been submitted and is marked Pending.');
      await loadComplaints();
    } catch (err) {
      setReportErr(err instanceof Error ? err.message : 'Could not submit report.');
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
          Safety &amp; Support
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage emergency contact details, review travel safety guidelines, and submit support
          reports.
        </p>
      </div>

      {/* Prototype Verification Status + Guidelines */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
                Prototype Verification Status
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Simulated academic verification only
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              <span>Demo Verified</span>
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            DUO uses simulated profile verification for this college diploma prototype. We do{' '}
            <strong>not</strong> collect Aadhaar numbers, government ID scans, or biometric data.
          </p>

          <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-700">
            <p className="font-semibold text-[#0B1E3D]">Essential Ride-Sharing Guidelines:</p>
            <ul className="space-y-1.5 list-disc pl-4">
              <li>Always confirm the pickup point and vehicle details before boarding.</li>
              <li>For Bike rides, both rider and pillion passenger must wear ISI-certified helmets.</li>
              <li>Share your live route and trip details with your saved emergency contact.</li>
              <li>Use the in-app completion confirmation and report any concern immediately.</li>
            </ul>
          </div>
        </section>

        {/* Emergency Contact Form */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <PhoneCall className="w-4 h-4 text-blue-700" />
            <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
              Personal &amp; Emergency Contact
            </h2>
          </div>

          {contactMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {contactMsg}
            </div>
          )}
          {contactErr && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {contactErr}
            </div>
          )}

          <form onSubmit={handleSaveEmergency} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Your Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Emergency Contact Name
                </label>
                <input
                  type="text"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                  placeholder="Parent / Guardian name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Emergency Contact Phone
                </label>
                <input
                  type="tel"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingContact}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold"
            >
              {savingContact ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>Save Contact Info</span>
            </button>
          </form>
        </section>
      </div>

      {/* Report a Problem + Complaint History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-blue-700" />
            <h2 className="font-display text-lg font-bold text-[#0B1E3D]">Report a Problem</h2>
          </div>

          {reportMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {reportMsg}
            </div>
          )}
          {reportErr && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {reportErr}
            </div>
          )}

          <form onSubmit={handleSubmitComplaint} className="space-y-3.5">
            <div>
              <label htmlFor="comp-cat" className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                id="comp-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Safety">Safety</option>
                <option value="Driver Conduct">Driver Conduct</option>
                <option value="Route Issue">Route Issue</option>
                <option value="App Bug">App Bug</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="comp-subj" className="block text-xs font-semibold text-slate-700 mb-1">
                Subject
              </label>
              <input
                id="comp-subj"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of the issue"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="comp-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Description
              </label>
              <textarea
                id="comp-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened, route details, and how we can assist..."
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submittingReport}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0B1E3D] hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold"
            >
              {submittingReport && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Submit Complaint</span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0B1E3D]">Your Submitted Reports</h2>

          {loadingComplaints ? (
            <div className="h-32 rounded-lg bg-slate-100 animate-pulse" />
          ) : complaints.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              You have not submitted any support reports.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {complaints.map((item) => (
                <div key={item.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">{item.subject}</p>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        item.status === 'resolved'
                          ? 'text-emerald-700'
                          : item.status === 'under_review'
                            ? 'text-blue-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {item.category} ·{' '}
                    <span className="font-mono-num">
                      {new Date(item.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </p>
                  <p className="text-xs text-slate-700">{item.description}</p>
                  {item.adminNote && (
                    <p className="text-xs text-blue-800 bg-blue-50 rounded-md p-2 border border-blue-100">
                      Admin Note: {item.adminNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
