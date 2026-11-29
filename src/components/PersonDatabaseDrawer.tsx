import { useState, useRef, useMemo, useEffect } from "react";
import {
  Drawer,
  Box,
  Typography,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  IconButton,
  Divider,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Badge,
  InputAdornment,
  Tooltip,
  Alert,
  Paper,
} from "@mui/material";
import {
  Delete,
  Close,
  Group,
  Edit,
  PhotoCamera,
  Search,
  Clear,
  FileDownload,
  FileUpload,
  AddPhotoAlternate,
  Check,
} from "@mui/icons-material";
import { Person } from "@/data/persons";
import { useFirestoreFaces } from "@/hooks/useFirestoreFaces";

function formatDateBR(dateString?: string): string {
  if (!dateString) return "Recente";
  if (dateString.includes("-")) {
    const [year, month, day] = dateString.split("-");
    if (year && month && day) {
      return `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year}`;
    }
  }
  return dateString;
}

interface PersonDatabaseDrawerProps {
  open: boolean;
  onClose: () => void;
  persons: Person[];
  onRemovePerson: (id: string) => void;
  onUpdatePerson: (id: string, newName: string, newImageSrc?: string, newAdditionalPhotos?: string[]) => Promise<void>;
  onImportJSON: (jsonString: string) => Promise<void>;
}

export default function PersonDatabaseDrawer({
  open,
  onClose,
  persons,
  onRemovePerson,
  onUpdatePerson,
  onImportJSON,
}: PersonDatabaseDrawerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const { pendingFaces, approveFace, deleteFace } = useFirestoreFaces(open);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [editName, setEditName] = useState("");
  const [editImageSrc, setEditImageSrc] = useState<string | null>(null);
  const [editAdditionalPhotos, setEditAdditionalPhotos] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const [editCameraOpen, setEditCameraOpen] = useState(false);
  const editVideoRef = useRef<HTMLVideoElement>(null);
  const editStreamRef = useRef<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const multiFileInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editCameraOpen) {
      navigator.mediaDevices
        ?.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } })
        .then((stream) => {
          editStreamRef.current = stream;
          if (editVideoRef.current) {
            editVideoRef.current.srcObject = stream;
          }
        })
        .catch(() => {
          setEditCameraOpen(false);
        });
    } else {
      if (editStreamRef.current) {
        editStreamRef.current.getTracks().forEach((t) => t.stop());
        editStreamRef.current = null;
      }
    }
    return () => {
      if (editStreamRef.current) {
        editStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [editCameraOpen]);

  const capturePhotoForEdit = () => {
    if (editVideoRef.current) {
      const video = editVideoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        setEditAdditionalPhotos((prev) => [...prev, dataUrl]);
        setEditCameraOpen(false);
      }
    }
  };

  const filteredPersons = useMemo(() => {
    if (!searchTerm.trim()) return persons;
    const term = searchTerm.toLowerCase().trim();
    return persons.filter((p) => p.name.toLowerCase().includes(term));
  }, [persons, searchTerm]);

  const handleOpenEdit = (person: Person) => {
    setEditingPerson(person);
    setEditName(person.name);
    setEditImageSrc(null);
    setEditAdditionalPhotos(person.additionalPhotos || []);
  };

  const handleCloseEdit = () => {
    setEditingPerson(null);
    setEditName("");
    setEditImageSrc(null);
    setEditAdditionalPhotos([]);
    setIsSaving(false);
    setEditCameraOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (typeof ev.target?.result === "string") {
          setEditImageSrc(ev.target.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMultiFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    e.target.value = "";
    if (files && files.length > 0) {
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (typeof ev.target?.result === "string") {
            setEditAdditionalPhotos((prev) => [...prev, ev.target!.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleRemoveAdditionalPhoto = (idx: number) => {
    setEditAdditionalPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveEdit = async () => {
    if (!editingPerson || !editName.trim()) return;
    setIsSaving(true);
    try {
      await onUpdatePerson(
        editingPerson.id,
        editName.trim(),
        editImageSrc || undefined,
        editAdditionalPhotos
      );
      handleCloseEdit();
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(persons, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `fmp_reconhece_base_${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleJSONFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setImportError(null);
    setImportStatus(null);

    if (file) {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const content = ev.target?.result as string;
          await onImportJSON(content);
          setImportStatus("Base importada com sucesso!");
          setTimeout(() => setImportStatus(null), 3000);
        } catch (err) {
          setImportError(err instanceof Error ? err.message : "Erro ao importar arquivo JSON.");
          setTimeout(() => setImportError(null), 4000);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <>
      <Drawer anchor="right" open={open} onClose={onClose}>
        <Box sx={{ width: { xs: 320, sm: 400 }, p: 3, display: "flex", flexDirection: "column", height: "100%" }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Group color="primary" />
              <Typography variant="subtitle1" fontWeight="bold">
                Cadastros ({persons.length})
              </Typography>
            </Stack>
            <IconButton onClick={onClose} size="small">
              <Close fontSize="small" />
            </IconButton>
          </Stack>

          {pendingFaces.length > 0 && (
            <Box sx={{ mb: 2, p: 1.5, borderRadius: 2, bgcolor: "action.hover" }}>
              <Typography variant="caption" fontWeight={700} color="warning.main" sx={{ display: "block", mb: 1 }}>
                SOLICITAÇÕES PENDENTES ({pendingFaces.length})
              </Typography>
              <Stack spacing={1}>
                {pendingFaces.map((face) => (
                  <Stack key={face.id} direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
                      <Avatar src={face.photoDataUrl} alt={face.name} sx={{ width: 34, height: 34 }} />
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {face.name}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={0.5}>
                      <Tooltip title="Aprovar cadastro">
                        <IconButton size="small" color="success" onClick={() => approveFace(face.id)}>
                          <Check fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Rejeitar solicitação">
                        <IconButton size="small" color="error" onClick={() => deleteFace(face.id)}>
                          <Close fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            </Box>
          )}

          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
            <Tooltip title="Exportar Backup da Base em JSON">
              <Button
                variant="outlined"
                size="small"
                fullWidth
                startIcon={<FileDownload />}
                onClick={handleExportJSON}
                disabled={persons.length === 0}
                sx={{
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.8rem",
                  py: 0.6,
                }}
              >
                Exportar JSON
              </Button>
            </Tooltip>

            <Tooltip title="Importar Cadastros a partir de arquivo JSON">
              <Button
                variant="outlined"
                size="small"
                fullWidth
                startIcon={<FileUpload />}
                onClick={() => jsonInputRef.current?.click()}
                sx={{
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.8rem",
                  py: 0.6,
                }}
              >
                Importar JSON
              </Button>
            </Tooltip>

            <input
              ref={jsonInputRef}
              type="file"
              hidden
              accept=".json,application/json"
              onChange={handleJSONFileSelected}
            />
          </Stack>

          {importStatus && (
            <Alert severity="success" sx={{ mb: 2, py: 0.2, fontSize: "0.8rem" }}>
              {importStatus}
            </Alert>
          )}

          {importError && (
            <Alert severity="error" sx={{ mb: 2, py: 0.2, fontSize: "0.8rem" }}>
              {importError}
            </Alert>
          )}

          <TextField
            placeholder="Pesquisar por nome..."
            size="small"
            fullWidth
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" sx={{ color: "text.secondary" }} />
                </InputAdornment>
              ),
              endAdornment: searchTerm ? (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearchTerm("")}>
                    <Clear fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : null,
            }}
            sx={{
              mb: 2,
              "& .MuiOutlinedInput-root": {
                borderRadius: 2.5,
                bgcolor: "action.hover",
                "& fieldset": { border: "none" },
                "&:hover fieldset": { border: "none" },
                "&.Mui-focused fieldset": { border: "none" },
              },
            }}
          />

          <Divider sx={{ mb: 1.5 }} />

          <Box sx={{ flex: 1, overflowY: "auto" }}>
            {filteredPersons.length === 0 ? (
              <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 4 }}>
                {searchTerm ? "Nenhum cadastro encontrado para a busca." : "Nenhum rosto cadastrado no sistema."}
              </Typography>
            ) : (
              <List disablePadding>
                {filteredPersons.map((person) => (
                  <ListItem
                    key={person.id}
                    secondaryAction={
                      <Stack direction="row" spacing={0.5}>
                        <IconButton
                          edge="end"
                          aria-label="editar"
                          size="small"
                          color="default"
                          onClick={() => handleOpenEdit(person)}
                          sx={{ opacity: 0.7, "&:hover": { opacity: 1, color: "primary.main" } }}
                        >
                          <Edit fontSize="small" />
                        </IconButton>
                        <IconButton
                          edge="end"
                          aria-label="remover"
                          size="small"
                          color="default"
                          onClick={() => onRemovePerson(person.id)}
                          sx={{ opacity: 0.7, "&:hover": { opacity: 1, color: "error.main" } }}
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      </Stack>
                    }
                    sx={{ borderBottom: 1, borderColor: "divider", py: 1.5 }}
                  >
                    <ListItemAvatar>
                      <Avatar src={person.imageSrc} alt={person.name} sx={{ width: 44, height: 44 }} />
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Typography variant="body2" fontWeight="bold">{person.name}</Typography>
                          {person.additionalPhotos && person.additionalPhotos.length > 0 && (
                            <Typography variant="caption" sx={{ bgcolor: "action.hover", px: 0.8, py: 0.2, borderRadius: 1, fontSize: "0.7rem", fontWeight: 600 }}>
                              +{person.additionalPhotos.length} fotos
                            </Typography>
                          )}
                        </Stack>
                      }
                      secondary={<Typography variant="caption" color="text.secondary">{formatDateBR(person.registeredAt)}</Typography>}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
        </Box>
      </Drawer>

      <Dialog
        open={Boolean(editingPerson)}
        onClose={handleCloseEdit}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3.5,
            p: 1,
            boxShadow: "0 10px 40px rgba(0,0,0,0.12)",
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: "bold", fontSize: "1.2rem", pb: 1, pt: 2 }}>
          Editar Cadastro
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", alignItems: "center", pt: 1, gap: 2.5 }}>
          <Badge
            overlap="circular"
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            badgeContent={
              <Tooltip title="Trocar foto principal">
                <IconButton
                  size="small"
                  onClick={() => fileInputRef.current?.click()}
                  sx={{
                    bgcolor: "primary.main",
                    color: "#ffffff",
                    "&:hover": { bgcolor: "primary.dark" },
                    boxShadow: 2,
                    width: 32,
                    height: 32,
                  }}
                >
                  <PhotoCamera sx={{ fontSize: 17 }} />
                </IconButton>
              </Tooltip>
            }
          >
            <Avatar
              src={editImageSrc || editingPerson?.imageSrc}
              alt={editName}
              sx={{ width: 92, height: 92, boxShadow: 2, border: 2, borderColor: "background.paper" }}
            />
          </Badge>

          <input
            ref={fileInputRef}
            type="file"
            hidden
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
          />

          <TextField
            label="Nome Completo"
            fullWidth
            size="small"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            disabled={isSaving}
            autoFocus
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 2,
              },
            }}
          />

          <Paper
            elevation={0}
            sx={{
              width: "100%",
              p: 2,
              borderRadius: 2.5,
              bgcolor: "action.hover",
              boxSizing: "border-box",
            }}
          >
            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} sx={{ mb: 2 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle2" fontWeight="bold" sx={{ fontSize: "0.85rem", color: "text.primary" }}>
                  Fotos Adicionais
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap display="block">
                  {editAdditionalPhotos.length === 0
                    ? "Nenhuma foto extra cadastrada"
                    : `${editAdditionalPhotos.length} foto(s) de reforço`}
                </Typography>
              </Box>

              <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                <Tooltip title="Tirar foto pela webcam">
                  <IconButton
                    size="small"
                    onClick={() => setEditCameraOpen(true)}
                    sx={{
                      bgcolor: "background.paper",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                      p: 1,
                      borderRadius: 2,
                      "&:hover": { bgcolor: "background.paper" },
                    }}
                  >
                    <PhotoCamera fontSize="small" color="primary" />
                  </IconButton>
                </Tooltip>

                <Tooltip title="Enviar fotos do dispositivo">
                  <IconButton
                    size="small"
                    onClick={() => multiFileInputRef.current?.click()}
                    sx={{
                      bgcolor: "background.paper",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                      p: 1,
                      borderRadius: 2,
                      "&:hover": { bgcolor: "background.paper" },
                    }}
                  >
                    <AddPhotoAlternate fontSize="small" color="primary" />
                  </IconButton>
                </Tooltip>
              </Stack>

              <input
                ref={multiFileInputRef}
                type="file"
                hidden
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleMultiFileChange}
              />
            </Stack>

            {editAdditionalPhotos.length > 0 && (
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mt: 1.5, pt: 0.5 }}>
                {editAdditionalPhotos.map((photo, index) => (
                  <Box key={index} sx={{ position: "relative" }}>
                    <Box
                      component="img"
                      src={photo}
                      alt={`Foto extra ${index + 1}`}
                      sx={{
                        width: 52,
                        height: 52,
                        borderRadius: 2,
                        objectFit: "cover",
                        border: 1,
                        borderColor: "divider",
                        boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                      }}
                    />
                    <IconButton
                      size="small"
                      onClick={() => handleRemoveAdditionalPhoto(index)}
                      sx={{
                        position: "absolute",
                        top: -6,
                        right: -6,
                        bgcolor: "error.main",
                        color: "white",
                        p: 0.3,
                        boxShadow: 2,
                        "&:hover": { bgcolor: "error.dark" },
                      }}
                    >
                      <Close sx={{ fontSize: 13 }} />
                    </IconButton>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, pt: 1, gap: 1 }}>
          <Button
            onClick={handleCloseEdit}
            disabled={isSaving}
            sx={{
              bgcolor: "action.hover",
              color: "text.primary",
              borderRadius: 2.5,
              px: 2.5,
              py: 0.9,
              fontWeight: 600,
              textTransform: "none",
              "&:hover": { bgcolor: "action.selected" },
            }}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="primary"
            disableElevation
            onClick={handleSaveEdit}
            disabled={!editName.trim() || isSaving}
            sx={{
              borderRadius: 2.5,
              px: 3,
              py: 0.9,
              fontWeight: 600,
              textTransform: "none",
            }}
          >
            {isSaving ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={editCameraOpen} onClose={() => setEditCameraOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: "bold", pb: 1 }}>
          Tirar Foto Complementar
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", alignItems: "center", pt: 1 }}>
          <Box
            sx={{
              position: "relative",
              width: "100%",
              aspectRatio: "4/3",
              borderRadius: 2,
              overflow: "hidden",
              bgcolor: "black",
              mb: 2,
            }}
          >
            <video
              ref={editVideoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transform: "scaleX(-1)",
              }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, justifyContent: "space-between" }}>
          <Button
            onClick={() => setEditCameraOpen(false)}
            sx={{
              bgcolor: "action.hover",
              color: "text.primary",
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={<PhotoCamera />}
            disableElevation
            onClick={capturePhotoForEdit}
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
          >
            Capturar Foto
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
