import { Link } from "react-router-dom";
import SmartImage from "@/components/ui/smart-image";

interface BlogCardProps {
  image: string;
  title: string;
  excerpt: string;
  slug: string;
  readTime?: string;
}

const BlogCard = ({ image, title, excerpt, slug, readTime }: BlogCardProps) => {
  return (
    <div className="group bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border border-border flex flex-col h-full">
      <div className="aspect-video overflow-hidden">
        <SmartImage
          src={image}
          alt={title}
          wrapperClassName="h-full w-full"
          imageClassName="group-hover:scale-105 transition-transform duration-500"
        />
      </div>
      <div className="p-4 sm:p-5 flex flex-col flex-1">
        {readTime && (
          <span className="text-xs text-muted-foreground font-medium">⏱️ {readTime}</span>
        )}
        <h3 className="font-display font-semibold text-foreground text-lg mt-1 mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed mb-3 flex-1 line-clamp-3">{excerpt}</p>
        <div className="flex justify-center mt-auto">
          <Link
            to={`/blog/${slug}`}
            className="inline-block bg-primary text-primary-foreground px-5 py-2 rounded-lg text-sm font-display font-medium hover:bg-primary/85 transition-colors"
          >
            לקרוא בלי לנבוח 📖
          </Link>
        </div>
      </div>
    </div>
  );
};

export default BlogCard;
