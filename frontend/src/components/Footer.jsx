import { Clock, Headphones, Instagram, Mail, MessageCircle, Phone } from "lucide-react";

export function Footer({ store, onOpenSac, isCustomer }) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <strong style={{ color: "#FFFFFF", fontFamily: "Fraunces, serif", fontSize: "1.05rem" }}>
            {store.name}
          </strong>
          <div style={{ fontSize: "0.82rem", opacity: 0.78 }}>{store.tagline}</div>
        </div>

        <div className="footer-contacts">
          <span className="footer-contact-item">
            <Mail size={15} color="#6EE7B7" /> {store.email}
          </span>
          <span className="footer-contact-item">
            <Phone size={15} color="#6EE7B7" /> {store.phone}
          </span>
          <span className="footer-contact-item">
            <MessageCircle size={15} color="#6EE7B7" /> WhatsApp: {store.whatsapp}
          </span>
          <span className="footer-contact-item">
            <Instagram size={15} color="#6EE7B7" /> {store.instagram}
          </span>
          <span className="footer-contact-item">
            <Clock size={15} color="#6EE7B7" /> {store.hours}
          </span>
        </div>

        {isCustomer && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenSac}>
            <Headphones size={15} />
            SAC — Dúvidas e Reclamações
          </button>
        )}
      </div>
    </footer>
  );
}
