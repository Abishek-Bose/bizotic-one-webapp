// Renders a schema.org JSON-LD <script>. Safe in both server and client
// components — `data` is a plain object serialized to JSON.
export default function JsonLd({ data }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  )
}
