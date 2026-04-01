"use client";
import { buttonVariants } from "@/components/ui/button";

export default function Hero() {
  return (
    <section className="section">
      <div className="container">
        <h2>Never miss a Valorant Patch again!</h2>
        <span>
          Get instant, clean, easy-to-read patch notes delivered straight to
          your Discord server. <br />
        </span>
        <a
          href="https://discord.com/oauth2/authorize?client_id=1204815740918693898"
          target="_blank"
          className={buttonVariants({ variant: "default", size: "lg" })}
        >
          Invite to server
        </a>
      </div>
    </section>
  );
}
