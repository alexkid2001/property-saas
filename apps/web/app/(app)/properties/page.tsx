import type { Metadata } from "next";
import Alert from "@mui/material/Alert";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Properties · Property SaaS" };

export default async function PropertiesPage() {
  const supabase = await createClient();
  // RLS limits rows to the caller's organization; no organization_id filter needed here.
  const { data: properties, error } = await supabase
    .from("properties")
    .select("id, name, address, city")
    .order("name");

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        Properties
      </Typography>
      {error ? (
        <Alert severity="error">Could not load properties. Try again later.</Alert>
      ) : properties.length === 0 ? (
        <Typography color="text.secondary">No properties yet.</Typography>
      ) : (
        <Stack spacing={1.5}>
          {properties.map((property) => (
            <Card key={property.id} variant="outlined">
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {property.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {[property.address, property.city].filter(Boolean).join(", ") || "No address"}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
