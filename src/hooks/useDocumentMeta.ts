import { useEffect } from "react";

interface DocumentMetaOptions {
  title: string;
  description: string;
  ogType?: string;
}

function upsertMetaTag(
  selector: string,
  attribute: "name" | "property",
  key: string,
  content: string,
) {
  let tag = document.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

/**
 * Updates document title, meta description, and Open Graph tags for the active page.
 */
export function useDocumentMeta({
  title,
  description,
  ogType = "website",
}: DocumentMetaOptions) {
  useEffect(() => {
    document.title = title;
    upsertMetaTag('meta[name="description"]', "name", "description", description);
    upsertMetaTag('meta[property="og:title"]', "property", "og:title", title);
    upsertMetaTag(
      'meta[property="og:description"]',
      "property",
      "og:description",
      description,
    );
    upsertMetaTag('meta[property="og:type"]', "property", "og:type", ogType);
  }, [title, description, ogType]);
}
