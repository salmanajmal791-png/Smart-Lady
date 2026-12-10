import { useState, type FormEvent } from 'react';
import { Clock, MapPin, MessageCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { WHATSAPP_DISPLAY, WHATSAPP_LINK } from '../utils/format.ts';

export function AboutPage() {
  const { navigate } = useStore();
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
            Our Heritage · Gujranwala, Pakistan
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#181615] leading-tight">
            Crafted by Hand for Modern Pakistani Women
          </h1>
          <p className="text-base text-[#4A413E] leading-relaxed">
            Founded by <strong>Sulman Ajmal</strong> on Sialkot Road in Gujranwala, Smart Lady brings
            together three generations of Punjabi shoemaking craftsmanship and contemporary feminine
            design. From hand-worked bridal zardozi heels and pure velvet khussas to softly cushioned
            everyday flats, every pair is lasted and finished in small batches.
          </p>
          <p className="text-sm text-[#544A47] leading-relaxed">
            We believe Pakistani women should never have to choose between intricate beauty and
            walkable comfort—whether navigating a 6-hour walima reception or daily university and
            office routines.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-6 py-3 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold hover:bg-[#312C2A]"
            >
              Explore Footwear
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="px-6 py-3 rounded-lg border border-[#181615] text-[#181615] text-xs font-semibold hover:bg-[#F4ECE8]"
            >
              Visit or Contact Us
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#E6DDD7] aspect-[4/3] bg-[#F4ECE8]">
          <SafeImage
            src="/src/assets/images/product_velvet_khussa_1796762853771.jpg"
            alt="Handcrafted Pakistani velvet khussa embroidery from our Gujranwala atelier"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#E6DDD7] pt-10">
        {[
          {
            title: 'Anatomical Cushioning',
            body: 'Dual-density memory-foam footbeds built into every heel, khussa, and sandal for effortless wear.',
          },
          {
            title: 'Gujranwala Craftsmanship',
            body: 'Hand-stitched tilla, dabka, and pearl embroidery created directly with master artisans in Punjab.',
          },
          {
            title: 'Transparent Pakistani Checkout',
            body: 'Pay effortlessly via EasyPaisa, JazzCash, SadaPay, NayaPay, or Meezan Bank IBFT with WhatsApp confirmation.',
          },
        ].map((card) => (
          <div key={card.title} className="bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#181615]">{card.title}</h2>
            <p className="text-sm text-[#544A47] leading-relaxed">{card.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { showToast } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Sizing & Bridal Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not send message');
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
      showToast('Message received! Sulman Ajmal’s team will reply shortly.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Message failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="border-b border-[#E6DDD7] pb-6 mb-10">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
          Client Concierge
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#181615] mt-1">Contact Us</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#181615]">
              Smart Lady Atelier — Gujranwala
            </h2>
            <div className="space-y-4 text-sm text-[#544A47]">
              <p className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#8C5B61] shrink-0 mt-1" />
                <span>
                  <strong className="text-[#181615] block">Business Address</strong>
                  Sialkot Road, Gujranwala, Punjab, Pakistan (Owner: Sulman Ajmal)
                </span>
              </p>
              <p className="flex items-start gap-3">
                <MessageCircle className="w-4 h-4 text-[#8C5B61] shrink-0 mt-1" />
                <span>
                  <strong className="text-[#181615] block">WhatsApp Business</strong>
                  <a
                    href={WHATSAPP_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#8C5B61] hover:underline"
                  >
                    {WHATSAPP_DISPLAY}
                  </a>
                </span>
              </p>
              <p className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#8C5B61] shrink-0 mt-1" />
                <span>
                  <strong className="text-[#181615] block">Customer Support Hours</strong>
                  Monday – Saturday · 10:00 AM – 9:00 PM PKT
                </span>
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#EAE1DC] rounded-2xl p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold text-[#181615]">Send a Message</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1">Phone / WhatsApp</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#544A47] mb-1">Message *</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we assist with your order, custom bridal sizing, or delivery?"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-7 py-3 rounded-lg bg-[#181615] text-[#FAF7F4] text-sm font-semibold hover:bg-[#312C2A] transition-colors disabled:opacity-60"
          >
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
      <div className="border-b border-[#E6DDD7] pb-5">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
          Legal &amp; Trust
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#181615] mt-1">Privacy Policy</h1>
      </div>

      <div className="bg-white border border-[#EAE1DC] rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-[#4A413E] leading-relaxed">
        <div className="flex items-center gap-2 text-[#181615] font-semibold">
          <ShieldCheck className="w-4 h-4 text-[#8C5B61]" />
          <span>How Smart Lady Protects Your Information</span>
        </div>
        <p>
          Smart Lady Footwear (operated by Sulman Ajmal, Sialkot Road, Gujranwala) collects only the
          details required to fulfill your footwear orders, verify manual EasyPaisa/JazzCash/SadaPay/NayaPay/Bank
          transfers, and coordinate courier delivery across Pakistan.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#181615]">1. Information Collected</h2>
        <p>
          When placing an order or registering an account, we record your name, phone number, city,
          delivery address, order items, and uploaded payment proof screenshots solely for order
          verification and dispatch.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#181615]">2. Payment Proof Security</h2>
        <p>
          Uploaded transaction screenshots are restricted to authorized store administrators for
          confirming manual transfers and are never shared with third parties or external marketers.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#181615]">3. Contact &amp; Data Requests</h2>
        <p>
          To update or remove your account details, message us on WhatsApp Business at{' '}
          <strong>{WHATSAPP_DISPLAY}</strong>.
        </p>
      </div>
    </div>
  );
}

export function ReturnPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
      <div className="border-b border-[#E6DDD7] pb-5">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
          Client Promise
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#181615] mt-1">
          Return &amp; Exchange Policy
        </h1>
      </div>

      <div className="bg-white border border-[#EAE1DC] rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-[#4A413E] leading-relaxed">
        <div className="flex items-center gap-2 text-[#181615] font-semibold">
          <RefreshCw className="w-4 h-4 text-[#8C5B61]" />
          <span>7-Day Hassle-Free Size Exchange Across Pakistan</span>
        </div>
        <p>
          Every Smart Lady pair is inspected prior to dispatch from our Gujranwala workshop. If the shoe
          size does not fit as expected, we gladly arrange a size exchange within <strong>7 days</strong>{' '}
          of delivery.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#181615]">Eligibility Conditions</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Shoes must be unworn outdoors, with clean soles and original Smart Lady box packaging.</li>
          <li>Exchange requests must be initiated within 7 calendar days of receiving the parcel.</li>
          <li>Defective or wrongly dispatched items are replaced at zero courier cost to you.</li>
        </ul>
        <h2 className="font-display text-xl font-semibold text-[#181615]">How to Request an Exchange</h2>
        <p>
          Message your Order ID and requested EU size (36–41) to our WhatsApp desk at{' '}
          <strong>{WHATSAPP_DISPLAY}</strong>. Our team will schedule pickup and dispatch your replacement pair.
        </p>
      </div>
    </div>
  );
}
