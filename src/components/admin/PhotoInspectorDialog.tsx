import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Stack,
  Avatar,
  Chip,
} from "@mui/material";
import { Close } from "@mui/icons-material";
import { useState } from "react";

interface PhotoInspectorDialogProps {
  open: boolean;
  onClose: () => void;
  name: string;
  photoUrl: string;
  extraPhotos?: string[];
  status?: "pendente" | "aprovado";
}

export function PhotoInspectorDialog({
  open,
  onClose,
  name,
  photoUrl,
  extraPhotos = [],
  status,
}: PhotoInspectorDialogProps) {
  const [selectedImage, setSelectedImage] = useState<string>(photoUrl);

  const allPhotos = [photoUrl, ...extraPhotos].filter(Boolean);
  const activeImage = allPhotos.includes(selectedImage) ? selectedImage : photoUrl;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 700, pb: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="h6" fontWeight={700}>
            {name}
          </Typography>
          {status && (
            <Chip
              label={status === "aprovado" ? "Aprovado" : "Pendente"}
              color={status === "aprovado" ? "success" : "warning"}
              size="small"
              sx={{ fontWeight: 600, height: 22 }}
            />
          )}
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ p: 2, textAlign: "center" }}>
        <Box
          component="img"
          src={activeImage}
          alt={name}
          sx={{
            width: "100%",
            maxHeight: 380,
            objectFit: "contain",
            borderRadius: 2,
            bgcolor: "black",
            mb: 2,
          }}
        />

        {allPhotos.length > 1 && (
          <Stack direction="row" spacing={1} justifyContent="center" sx={{ overflowX: "auto", py: 0.5 }}>
            {allPhotos.map((img, idx) => (
              <Box
                key={idx}
                component="img"
                src={img}
                alt={`Miniatura ${idx + 1}`}
                onClick={() => setSelectedImage(img)}
                sx={{
                  width: 52,
                  height: 52,
                  objectFit: "cover",
                  borderRadius: 1.5,
                  cursor: "pointer",
                  border: 2,
                  borderColor: activeImage === img ? "primary.main" : "transparent",
                  opacity: activeImage === img ? 1 : 0.6,
                  "&:hover": { opacity: 1 },
                }}
              />
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined" sx={{ borderRadius: 2, textTransform: "none" }}>
          Fechar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
