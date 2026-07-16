import Layout from "./Layout";
import Hero from "./Hero";
import Features from "./Features";
import Pricing from "./Pricing";
import CTA from "./CTA";

export default function LandingPage() {
  return (
    <Layout>
      <Hero />
      <Features />
      <Pricing />
      <CTA />
    </Layout>
  );
}
