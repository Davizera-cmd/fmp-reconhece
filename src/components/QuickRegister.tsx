import { useState, useRef, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  Avatar,
  IconButton,
  Stack,
  Alert,
  Checkbox,
  FormControlLabel,
  Tooltip,
} from "@mui/material";
import {
  PersonAdd,
  Close,
  PhotoCamera,
  AddPhotoAlternate,
} from "@mui/icons-material";
import { compressImageToDataUrl } from "@/lib/imageCompression";

export interface RegisterPayload {
  name: string;
  additionalPhotos: string[];
  lgpdAccepted: boolean;
}

interface QuickRegisterProps {
  open: boolean;
  capturedImage: string;
  onRegister: (payload: RegisterPayload) => Promise<void> | void;
  onCancel: () => void;
}

export default function QuickRegister({
  open,
  capturedImage,
  onRegister,
  onCancel,
}: QuickRegisterProps) {
  const [name, setName] = useState("");
  const [additionalPhotos, setAdditionalPhotos] = useState<string[]>([]);
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (open) {
      setName("");
      setAdditionalPhotos([]);
      setLgpdAccepted(false);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && lgpdAccepted && !submitting) {
      setSubmitting(true);
      try {
        await onRegister({
          name: name.trim(),
          additionalPhotos,
          lgpdAccepted,
        });
      } finally {
        setSubmitting(false);
      }
    }
  };

  const startCamera = async () => {
    setCameraModalOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setCameraModalOpen(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraModalOpen(false);
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0);
    const rawData = canvas.toDataURL("image/jpeg", 0.9);
    const compressed = await compressImageToDataUrl(rawData);
    setAdditionalPhotos((prev) => [...prev, compressed]);
    stopCamera();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      for (let i = 0; i < files.length; i++) {
        const reader = new FileReader();
        reader.onload = async () => {
          if (typeof reader.result === "string") {
            const comp = await compressImageToDataUrl(reader.result);
            setAdditionalPhotos((prev) => [...prev, comp]);
          }
        };
        reader.readAsDataURL(files[i]);
      }
    }
  };

  const removePhoto = (index: number) => {
    setAdditionalPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onCancel}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          elevation: 0,
          sx: {
            borderRadius: 3.5,
            p: { xs: 1.5, sm: 2 },
            m: { xs: 1.5, sm: 3 },
            boxShadow: "0 12px 40px rgba(0, 0, 0, 0.12)",
          },
        }}
      >
        <form onSubmit={handleSubmit}>
          <DialogTitle
            sx={{
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              px: { xs: 1, sm: 2 },
              pt: 1,
              pb: 1.5,
              color: "primary.main",
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1.2}>
              <PersonAdd color="primary" />
              <Typography variant="h6" fontWeight={800} color="primary.main">
                Solicitar Cadastro
              </Typography>
            </Stack>
            <IconButton size="small" onClick={onCancel} sx={{ color: "text.secondary" }}>
              <Close fontSize="small" />
            </IconButton>
          </DialogTitle>

          <DialogContent sx={{ px: { xs: 1, sm: 2 }, pt: 1, pb: 2 }}>
            <Stack spacing={3} alignItems="center">
              <Avatar
                src={capturedImage}
                alt="Foto capturada"
                sx={{
                  width: 96,
                  height: 96,
                  borderRadius: 3,
                  border: 2,
                  borderColor: "primary.main",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.1)",
                }}
              />

              <TextField
                label="Nome Completo"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Maria da Silva"
                fullWidth
                size="small"
                required
                autoFocus
              />

              <Box sx={{ width: "100%", bgcolor: "action.hover", p: 2, borderRadius: 2.5 }}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "flex-start", sm: "center" }}
                  spacing={1}
                  sx={{ mb: 1.5 }}
                >
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    FOTOS COMPLEMENTARES ({additionalPhotos.length})
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Tooltip title="Tirar foto complementar pela webcam">
                      <Button
                        size="small"
                        startIcon={<PhotoCamera sx={{ fontSize: "16px !important" }} />}
                        onClick={startCamera}
                        sx={{
                          textTransform: "none",
                          fontWeight: 600,
                          fontSize: "0.78rem",
                          bgcolor: "background.paper",
                          color: "text.primary",
                          borderRadius: 1.5,
                          px: 1.2,
                          py: 0.4,
                          "&:hover": { bgcolor: "action.selected" },
                        }}
                      >
                        Webcam
                      </Button>
                    </Tooltip>
                    <Tooltip title="Adicionar fotos do computador">
                      <Button
                        size="small"
                        startIcon={<AddPhotoAlternate sx={{ fontSize: "16px !important" }} />}
                        onClick={() => fileInputRef.current?.click()}
                        sx={{
                          textTransform: "none",
                          fontWeight: 600,
                          fontSize: "0.78rem",
                          bgcolor: "background.paper",
                          color: "text.primary",
                          borderRadius: 1.5,
                          px: 1.2,
                          py: 0.4,
                          "&:hover": { bgcolor: "action.selected" },
                        }}
                      >
                        Upload
                      </Button>
                    </Tooltip>
                  </Stack>
                  <input
                    ref={fileInputRef}
                    type="file"
                    hidden
                    multiple
                    accept="image/*"
                    onChange={handleFileUpload}
                  />
                </Stack>

                {additionalPhotos.length === 0 ? (
                  <Typography variant="caption" color="text.secondary" textAlign="center" sx={{ display: "block", py: 1 }}>
                    Nenhuma foto complementar adicionada.
                  </Typography>
                ) : (
                  <Stack direction="row" spacing={1.2} sx={{ overflowX: "auto", py: 0.5 }}>
                    {additionalPhotos.map((photo, idx) => (
                      <Box key={idx} sx={{ position: "relative", flexShrink: 0 }}>
                        <Box
                          component="img"
                          src={photo}
                          alt={`Extra ${idx + 1}`}
                          sx={{
                            width: 54,
                            height: 54,
                            borderRadius: 2,
                            objectFit: "cover",
                            boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                          }}
                        />
                        <IconButton
                          size="small"
                          onClick={() => removePhoto(idx)}
                          sx={{
                            position: "absolute",
                            top: -6,
                            right: -6,
                            bgcolor: "error.main",
                            color: "white",
                            p: 0.2,
                            "&:hover": { bgcolor: "error.dark" },
                          }}
                        >
                          <Close sx={{ fontSize: 12 }} />
                        </IconButton>
                      </Box>
                    ))}
                  </Stack>
                )}
              </Box>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={lgpdAccepted}
                    onChange={(e) => setLgpdAccepted(e.target.checked)}
                    color="primary"
                  />
                }
                label={
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.45 }}>
                    Autorizo o armazenamento da minha imagem e vetor facial para fins estritamente acadêmicos (LGPD).
                  </Typography>
                }
              />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: { xs: 1, sm: 2 }, pb: 1.5, pt: 0, justifyContent: "flex-end", gap: 1 }}>
            <Button
              onClick={onCancel}
              disabled={submitting}
              sx={{
                bgcolor: "action.hover",
                color: "text.primary",
                borderRadius: 2,
                px: 2.5,
                fontWeight: 600,
                textTransform: "none",
                "&:hover": { bgcolor: "action.selected" },
              }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={!name.trim() || !lgpdAccepted || submitting}
              disableElevation
              sx={{
                borderRadius: 2,
                px: 3,
                fontWeight: 600,
                textTransform: "none",
              }}
            >
              {submitting ? "Enviando..." : "Enviar Solicitação"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={cameraModalOpen} onClose={stopCamera} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Capturar Foto Adicional</DialogTitle>
        <DialogContent sx={{ textAlign: "center", p: 2 }}>
          <Box
            component="video"
            ref={videoRef}
            autoPlay
            playsInline
            muted
            sx={{ width: "100%", height: 260, objectFit: "cover", borderRadius: 2, bgcolor: "black" }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={stopCamera} sx={{ borderRadius: 2, textTransform: "none" }}>
            Cancelar
          </Button>
          <Button onClick={capturePhoto} variant="contained" sx={{ borderRadius: 2, textTransform: "none" }}>
            Capturar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
