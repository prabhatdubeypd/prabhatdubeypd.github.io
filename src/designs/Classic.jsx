import Books from "../components/Books";
import Footer from "../components/Footer";
import Hero from "../components/Hero";
import InTurns from "../components/InTurns";
import Navbar from "../components/Navbar";
import Snippets from "../components/Snippets";
import Story from "../components/Story";

/** The original design. */
export default function Classic() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 pt-28">
        <Hero />
        <InTurns><Books /><Snippets /><Story /></InTurns>
      </main>
      <InTurns><Footer /></InTurns>
    </>
  );
}
