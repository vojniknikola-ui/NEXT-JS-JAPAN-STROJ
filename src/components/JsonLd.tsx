// Part names are typed in by hand. Escape "<" so none of them can close the script element.
export default function JsonLd({ data }: { data: object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c'),
  }} />;
}
