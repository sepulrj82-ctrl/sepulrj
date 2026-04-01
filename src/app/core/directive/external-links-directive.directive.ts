import { Directive, HostListener } from "@angular/core";

@Directive({
  selector: "[appExternalLinksDirective]",
  standalone: true,
})
export class ExternalLinksDirectiveDirective {
  @HostListener("click", ["$event"])
  onClick(event: MouseEvent) {
    const target = event.target as HTMLElement;

    if (target.tagName === "A") {
      const anchor = target as HTMLAnchorElement;
      let href = anchor.getAttribute("href");

      if (!href) return;

      // Fix malformed https// or http// (missing colon)
      if (href.startsWith("https//")) {
        href = href.replace("https//", "https://");
      } else if (href.startsWith("http//")) {
        href = href.replace("http//", "http://");
      }

      // Open only if it's external
      if (href.startsWith("http://") || href.startsWith("https://")) {
        event.preventDefault();
        window.open(href, "_blank", "noopener");
      }
    }
  }
}
