import { HeroScene } from "@/components/home/HeroScene";
import { HomeMenu } from "@/components/home/HomeMenu";

export default function HomePage() {
  return (
    <main className="relative h-screen w-full overflow-hidden bg-pitch-950">
      <div className="absolute inset-0">
        <HeroScene />
      </div>
      <HomeMenu />
    </main>
  );
}
