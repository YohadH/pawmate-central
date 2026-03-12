import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";

const OrderSuccessPage = () => {
  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main max-w-lg text-center">
          <ScrollReveal>
            <CheckCircle className="w-20 h-20 text-accent mx-auto mb-6" />
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-3">ההזמנה בוצעה! 🎉</h1>
            <p className="text-muted-foreground leading-relaxed mb-2">
              תודה רבה על הרכישה! ההזמנה שלכם בדרך אליכם.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-8">
              סאמר, רוקט ומילו שולחים ללקקות של תודה 🐾💛
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button variant="cta" size="lg" asChild>
                <Link to="/shop">להמשיך לקנות 🛒</Link>
              </Button>
              <Button variant="warm" size="lg" asChild>
                <Link to="/">לעמוד הראשי</Link>
              </Button>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </Layout>
  );
};

export default OrderSuccessPage;
