import { useEffect } from "react";

const BASE = "Pratik Patil | Frontend Developer";

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Pratik Patil` : BASE;
  }, [title]);
}
