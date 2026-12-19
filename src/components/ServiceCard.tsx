import { Phone, MapPin, MessageCircle } from "lucide-react";

interface ServiceCardProps {
  name: string;
  profession: string;
  location: string;
  phone: string;
  whatsapp?: string;
  description: string;
}

const ServiceCard = ({ name, profession, location, phone, whatsapp, description }: ServiceCardProps) => {
  return (
    <div className="bg-card rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-300 border border-border">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-display font-semibold text-foreground text-lg">{name}</h3>
          <span className="inline-block bg-accent/20 text-accent-foreground text-xs font-medium px-2.5 py-1 rounded-full mt-1">
            {profession}
          </span>
        </div>
      </div>
      <p className="text-muted-foreground text-sm leading-relaxed mb-4">{description}</p>
      <div className="space-y-2 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-leaf-text" />
          <span>{location}</span>
        </div>
        <div className="flex items-center gap-2">
          <Phone className="w-4 h-4 text-leaf-text" />
          <a href={`tel:${phone}`} className="hover:text-foreground transition-colors">{phone}</a>
        </div>
        {whatsapp && (
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-leaf-text" />
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
            >
              WhatsApp
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

export default ServiceCard;
