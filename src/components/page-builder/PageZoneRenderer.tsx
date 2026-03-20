import { useCMS } from "@/contexts/CMSContext";
import { GenericBlocksRenderer } from "@/components/page-builder/GenericBlocksRenderer";
import { normalizeGenericBlocks, pageZoneContentKey } from "@/lib/universalBlocks";

export function PageZoneRenderer({
  pageId,
  zone,
}: {
  pageId: string;
  zone: "before" | "after";
}) {
  const { getContent } = useCMS();
  const blocks = normalizeGenericBlocks(getContent(pageZoneContentKey(pageId, zone), null));

  if (blocks.length === 0) return null;

  return <GenericBlocksRenderer blocks={blocks} />;
}
