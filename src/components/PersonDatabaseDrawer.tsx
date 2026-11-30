import { useState, useRef, useMemo } from "react";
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
  Tabs,
  Tab,
  Card,
  CardContent,
  Select,
  MenuItem,
  FormControl,
  Fade,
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
  ZoomIn,
  CheckCircle,
  WarningAmber,
  Sort,
} from "@mui/icons-material";
import { FirestoreFaceRecord } from "@/services/faceRepository";
import { PhotoInspectorDialog } from "@/components/admin/PhotoInspectorDialog";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { compressImageToDataUrl } from "@/lib/imageCompression";

function formatDateBR(dateString?: string): string {
  if (!dateString) return "Recente";
  try {
    const d = new Date(dateString);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  } catch {
  }
  return dateString;
}

interface PersonDatabaseDrawerProps {
  open: boolean;
  onClose: () => void;
  faces: FirestoreFaceRecord[];
  pendingFaces: FirestoreFaceRecord[];
  approvedFaces: FirestoreFaceRecord[];
  onApproveFace: (id: string) => Promise<void>;
  onDeleteFace: (id: string) => Promise<void>;
  onCreateFace?: (payload: {
    id?: string;
    name: string;
    photoDataUrl: string;
    extraPhotos: string[];
    descriptors: Array<{ values: number[] }>;
  }) => Promise<string>;
  onUpdateFace: (
    id: string,
    payload: {
      name: string;
      photoDataUrl: string;
      extraPhotos: string[];
      descriptors: Array<{ values: number[] }>;
    }
  ) => Promise<void>;
  onExtractDescriptor: (imageSrc: string) => Promise<number[] | null>;
}

export default function PersonDatabaseDrawer({
  open,
  onClose,
  faces,
  pendingFaces,
  approvedFaces,
  onApproveFace,
  onDeleteFace,
  onCreateFace,
  onUpdateFace,
  onExtractDescriptor,
}: PersonDatabaseDrawerProps) {
  const [tabIndex, setTabIndex] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "name">("recent");
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const [inspectorData, setInspectorData] = useState<{
    open: boolean;
    name: string;
    photoUrl: string;
    extraPhotos: string[];
    status?: "pendente" | "aprovado";
  }>({ open: false, name: "", photoUrl: "", extraPhotos: [] });

  const [confirmDelete, setConfirmDelete] = useState<{
    open: boolean;
    id: string;
    name: string;
    isRejection: boolean;
  }>({ open: false, id: "", name: "", isRejection: false });

  const [editingFace, setEditingFace] = useState<FirestoreFaceRecord | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editImage, setEditImage] = useState("");
  const [editExtraPhotos, setEditExtraPhotos] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [editCameraOpen, setEditCameraOpen] = useState(false);
  const [editCameraTarget, setEditCameraTarget] = useState<"main" | "extra">("extra");
  const editVideoRef = useRef<HTMLVideoElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const extraPhotosInputRef = useRef<HTMLInputElement>(null);

  const currentList = tabIndex === 0 ? pendingFaces : approvedFaces;

  const filteredAndSorted = useMemo(() => {
    let result = currentList.filter((f) =>
      f.name.toLowerCase().includes(searchTerm.toLowerCase().trim())
    );

    if (sortBy === "name") {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    } else {
      result = [...result].sort((a, b) => {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tB - tA;
      });
    }

    return result;
  }, [currentList, searchTerm, sortBy]);

  const handleExportJSON = () => {
    const dataToExport = approvedFaces.map((f) => ({
      id: f.id,
      name: f.name,
      photoDataUrl: f.photoDataUrl,
      extraPhotos: f.extraPhotos || [],
      createdAt: f.createdAt,
    }));
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup_fmp_reconhece_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleJSONFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setImportStatus(null);
    setImportError(null);
    if (!file || !onCreateFace) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      const items = JSON.parse(text);
      if (!Array.isArray(items)) {
        throw new Error("Arquivo JSON inválido. Deve ser um array de cadastros.");
      }

      let count = 0;
      for (const item of items) {
        if (!item.name || !item.photoDataUrl) continue;
        const mainDesc = await onExtractDescriptor(item.photoDataUrl);
        if (!mainDesc) continue;

        const descriptors: Array<{ values: number[] }> = [{ values: mainDesc }];
        const extraPhotos: string[] = [];

        if (Array.isArray(item.extraPhotos)) {
          for (const extra of item.extraPhotos) {
            const desc = await onExtractDescriptor(extra);
            if (desc) {
              descriptors.push({ values: desc });
              extraPhotos.push(extra);
            }
          }
        }

        const existingRecord = item.id
          ? approvedFaces.find((f) => f.id === item.id)
          : null;

        if (existingRecord) {
          await onUpdateFace(existingRecord.id, {
            name: item.name,
            photoDataUrl: item.photoDataUrl,
            extraPhotos,
            descriptors,
          });
        } else {
          await onCreateFace({
            id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : undefined,
            name: item.name,
            photoDataUrl: item.photoDataUrl,
            extraPhotos,
            descriptors,
          });
        }
        count++;
      }

      setImportStatus(`${count} cadastro(s) processado(s) e sincronizado(s) com sucesso!`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Erro ao importar arquivo JSON.");
    } finally {
      setIsImporting(false);
    }
  };

  const handleOpenInspector = (face: FirestoreFaceRecord) => {
    setInspectorData({
      open: true,
      name: face.name,
      photoUrl: face.photoDataUrl,
      extraPhotos: face.extraPhotos || [],
      status: face.status,
    });
  };

  const handleStartEdit = (face: FirestoreFaceRecord) => {
    setEditingFace(face);
    setEditName(face.name);
    setEditImage(face.photoDataUrl);
    setEditExtraPhotos([...(face.extraPhotos || [])]);
    setEditError(null);
  };

  const handleSaveEdit = async () => {
    if (!editingFace) return;
    if (!editName.trim()) {
      setEditError("O nome não pode ficar em branco.");
      return;
    }
    setSavingEdit(true);
    setEditError(null);

    try {
      const descriptors: Array<{ values: number[] }> = [];

      const mainDesc = await onExtractDescriptor(editImage);
      if (!mainDesc) {
        throw new Error("Não foi possível detectar um rosto nítido na foto principal.");
      }
      descriptors.push({ values: mainDesc });

      for (let i = 0; i < editExtraPhotos.length; i++) {
        const extraDesc = await onExtractDescriptor(editExtraPhotos[i]);
        if (extraDesc) {
          descriptors.push({ values: extraDesc });
        }
      }

      await onUpdateFace(editingFace.id, {
        name: editName.trim(),
        photoDataUrl: editImage,
        extraPhotos: editExtraPhotos,
        descriptors,
      });

      setEditingFace(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao atualizar dados.";
      setEditError(msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const startEditCamera = async (target: "main" | "extra") => {
    setEditCameraTarget(target);
    setEditCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
      });
      if (editVideoRef.current) {
        editVideoRef.current.srcObject = stream;
        await editVideoRef.current.play();
      }
    } catch {
      setEditError("Não foi possível acessar a webcam.");
      setEditCameraOpen(false);
    }
  };

  const captureEditPhoto = async () => {
    if (!editVideoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = editVideoRef.current.videoWidth || 640;
    canvas.height = editVideoRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(editVideoRef.current, 0, 0);
    const rawDataUrl = canvas.toDataURL("image/jpeg", 0.9);
    const compressed = await compressImageToDataUrl(rawDataUrl);

    if (editCameraTarget === "main") {
      setEditImage(compressed);
    } else {
      setEditExtraPhotos((prev) => [...prev, compressed]);
    }
    closeEditCamera();
  };

  const closeEditCamera = () => {
    if (editVideoRef.current?.srcObject) {
      const stream = editVideoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
    }
    setEditCameraOpen(false);
  };

  const handleMainPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === "string") {
          const comp = await compressImageToDataUrl(reader.result);
          setEditImage(comp);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExtraPhotosUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      for (let i = 0; i < files.length; i++) {
        const reader = new FileReader();
        reader.onload = async () => {
          if (typeof reader.result === "string") {
            const comp = await compressImageToDataUrl(reader.result);
            setEditExtraPhotos((prev) => [...prev, comp]);
          }
        };
        reader.readAsDataURL(files[i]);
      }
    }
  };

  return (
    <>
      <Drawer anchor="right" open={open} onClose={onClose}>
        <Box sx={{ width: { xs: "100vw", sm: 540 }, p: 3, display: "flex", flexDirection: "column", height: "100%" }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Group color="primary" />
              <Typography variant="h6" fontWeight="bold">
                Painel Administrativo
              </Typography>
            </Stack>
            <IconButton onClick={onClose} size="small">
              <Close fontSize="small" />
            </IconButton>
          </Stack>

          <Tabs
            value={tabIndex}
            onChange={(_, val) => setTabIndex(val)}
            sx={{
              borderBottom: 1,
              borderColor: "divider",
              mb: 2.5,
              "& .MuiTabs-indicator": { height: 2.5, borderRadius: 1 },
            }}
          >
            <Tab
              label={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <span>Pendentes</span>
                  {pendingFaces.length > 0 && (
                    <Box
                      component="span"
                      sx={{
                        bgcolor: "warning.main",
                        color: "warning.contrastText",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        px: 0.9,
                        py: 0.1,
                        borderRadius: "10px",
                        lineHeight: 1.4,
                      }}
                    >
                      {pendingFaces.length}
                    </Box>
                  )}
                </Stack>
              }
              sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.92rem", px: 1 }}
            />
            <Tab
              label={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <span>Aprovados</span>
                  <Box
                    component="span"
                    sx={{
                      bgcolor: "action.hover",
                      color: "text.secondary",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      px: 0.9,
                      py: 0.1,
                      borderRadius: "10px",
                      lineHeight: 1.4,
                    }}
                  >
                    {approvedFaces.length}
                  </Box>
                </Stack>
              }
              sx={{ textTransform: "none", fontWeight: 700, fontSize: "0.92rem", px: 1 }}
            />
          </Tabs>

          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
            <Button
              variant="outlined"
              size="small"
              fullWidth
              startIcon={<FileDownload sx={{ fontSize: "16px !important" }} />}
              onClick={handleExportJSON}
              disabled={approvedFaces.length === 0}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
                fontSize: "0.8rem",
                py: 0.6,
                borderColor: "divider",
                color: "text.primary",
                "&:hover": { bgcolor: "action.hover", borderColor: "divider" },
              }}
            >
              Exportar JSON
            </Button>

            <Button
              variant="outlined"
              size="small"
              fullWidth
              startIcon={<FileUpload sx={{ fontSize: "16px !important" }} />}
              onClick={() => jsonInputRef.current?.click()}
              disabled={isImporting}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
                fontSize: "0.8rem",
                py: 0.6,
                borderColor: "divider",
                color: "text.primary",
                "&:hover": { bgcolor: "action.hover", borderColor: "divider" },
              }}
            >
              {isImporting ? "Importando..." : "Importar JSON"}
            </Button>

            <input
              ref={jsonInputRef}
              type="file"
              hidden
              accept=".json,application/json"
              onChange={handleJSONFileSelected}
            />
          </Stack>

          {importStatus && (
            <Alert severity="success" sx={{ mb: 2, py: 0.4, borderRadius: 2, fontSize: "0.8rem" }}>
              {importStatus}
            </Alert>
          )}

          {importError && (
            <Alert severity="error" sx={{ mb: 2, py: 0.4, borderRadius: 2, fontSize: "0.8rem" }}>
              {importError}
            </Alert>
          )}

          <Stack direction="row" spacing={1.5} sx={{ mb: 2 }}>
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
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2.5,
                  bgcolor: "action.hover",
                  "& fieldset": { border: "none" },
                  "&:hover fieldset": { border: "none" },
                  "&.Mui-focused fieldset": { border: "none" },
                },
              }}
            />
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                displayEmpty
                sx={{
                  borderRadius: 2.5,
                  bgcolor: "action.hover",
                  "& fieldset": { border: "none" },
                  fontWeight: 600,
                  fontSize: "0.82rem",
                }}
              >
                <MenuItem value="recent">Mais Recentes</MenuItem>
                <MenuItem value="name">Nome (A-Z)</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          <Box sx={{ flex: 1, overflowY: "auto", pr: 0.5 }}>
            {filteredAndSorted.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 8 }}>
                <Typography variant="body2" color="text.secondary">
                  {searchTerm
                    ? "Nenhum registro encontrado para essa busca."
                    : tabIndex === 0
                    ? "Nenhuma solicitação pendente no momento."
                    : "Nenhum cadastro ativo no Firestore."}
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {filteredAndSorted.map((face, index) => (
                  <Fade in timeout={250 + Math.min(index * 40, 400)} key={face.id}>
                    <Paper
                      elevation={0}
                      sx={{
                        p: 1.8,
                        borderRadius: 3,
                        bgcolor: "background.paper",
                        border: 1,
                        borderColor: "divider",
                        transition: "all 0.2s ease",
                        "&:hover": {
                          borderColor: "primary.light",
                          boxShadow: "0 6px 20px rgba(0, 0, 0, 0.04)",
                        },
                      }}
                    >
                      <Stack direction="row" spacing={1.8} alignItems="center" justifyContent="space-between">
                        <Stack
                          direction="row"
                          spacing={1.6}
                          alignItems="center"
                          sx={{ cursor: "pointer", flex: 1, minWidth: 0 }}
                          onClick={() => handleOpenInspector(face)}
                        >
                          <Avatar
                            src={face.photoDataUrl}
                            alt={face.name}
                            sx={{
                              width: 48,
                              height: 48,
                              borderRadius: 2,
                              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                            }}
                          />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={700} noWrap sx={{ fontSize: "0.92rem", color: "text.primary" }}>
                              {face.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: "block", fontSize: "0.75rem", mt: 0.2 }}>
                              {formatDateBR(face.createdAt)}
                            </Typography>
                            {face.extraPhotos && face.extraPhotos.length > 0 && (
                              <Typography variant="caption" sx={{ color: "primary.main", fontWeight: 600, fontSize: "0.72rem" }}>
                                +{face.extraPhotos.length} foto(s) extra
                              </Typography>
                            )}
                          </Box>
                        </Stack>

                        <Stack direction="row" spacing={1} alignItems="center">
                          {face.status === "pendente" ? (
                            <>
                              <Button
                                size="small"
                                variant="contained"
                                disableElevation
                                disabled={approvingId === face.id || deletingId === face.id}
                                onClick={async () => {
                                  setApprovingId(face.id);
                                  try {
                                    await onApproveFace(face.id);
                                  } finally {
                                    setApprovingId(null);
                                  }
                                }}
                                sx={{
                                  bgcolor: "#1e8e3e",
                                  color: "#ffffff",
                                  textTransform: "none",
                                  fontWeight: 600,
                                  fontSize: "0.82rem",
                                  borderRadius: 2,
                                  px: 2,
                                  py: 0.6,
                                  "&:hover": { bgcolor: "#137333" },
                                }}
                              >
                                {approvingId === face.id ? "Aprovando..." : "Aprovar"}
                              </Button>
                              <Button
                                size="small"
                                disabled={approvingId === face.id || deletingId === face.id}
                                onClick={() =>
                                  setConfirmDelete({
                                    open: true,
                                    id: face.id,
                                    name: face.name,
                                    isRejection: true,
                                  })
                                }
                                sx={{
                                  bgcolor: "action.hover",
                                  color: "error.main",
                                  textTransform: "none",
                                  fontWeight: 600,
                                  fontSize: "0.82rem",
                                  borderRadius: 2,
                                  px: 1.8,
                                  py: 0.6,
                                  "&:hover": { bgcolor: "action.selected" },
                                }}
                              >
                                {deletingId === face.id ? "Rejeitando..." : "Rejeitar"}
                              </Button>
                            </>
                          ) : (
                            <>
                              <IconButton
                                size="small"
                                onClick={() => handleStartEdit(face)}
                                sx={{
                                  bgcolor: "action.hover",
                                  color: "text.primary",
                                  borderRadius: 2,
                                  p: 0.8,
                                  "&:hover": { color: "primary.main", bgcolor: "action.selected" },
                                }}
                              >
                                <Edit fontSize="small" />
                              </IconButton>
                              <IconButton
                                size="small"
                                onClick={() =>
                                  setConfirmDelete({
                                    open: true,
                                    id: face.id,
                                    name: face.name,
                                    isRejection: false,
                                  })
                                }
                                sx={{
                                  bgcolor: "action.hover",
                                  color: "error.main",
                                  borderRadius: 2,
                                  p: 0.8,
                                  "&:hover": { bgcolor: "action.selected" },
                                }}
                              >
                                <Delete fontSize="small" />
                              </IconButton>
                            </>
                          )}
                        </Stack>
                      </Stack>
                    </Paper>
                  </Fade>
                ))}
              </Stack>
            )}
          </Box>
        </Box>
      </Drawer>

      <PhotoInspectorDialog
        open={inspectorData.open}
        onClose={() => setInspectorData((prev) => ({ ...prev, open: false }))}
        name={inspectorData.name}
        photoUrl={inspectorData.photoUrl}
        extraPhotos={inspectorData.extraPhotos}
        status={inspectorData.status}
      />

      <ConfirmDeleteDialog
        open={confirmDelete.open}
        onClose={() => setConfirmDelete((prev) => ({ ...prev, open: false }))}
        title={confirmDelete.isRejection ? "Rejeitar Solicitação" : "Excluir Cadastro Permanentemente"}
        description={
          confirmDelete.isRejection
            ? `Tem certeza que deseja rejeitar a solicitação de "${confirmDelete.name}"? Os dados de imagem e biometria serão excluídos em definitivo do banco de dados.`
            : `Tem certeza que deseja excluir o cadastro de "${confirmDelete.name}"? Esta ação removerá a biometria facial e a foto do sistema de forma irreversível.`
        }
        confirmLabel={confirmDelete.isRejection ? "Rejeitar e Apagar" : "Excluir Definitivamente"}
        onConfirm={async () => {
          setDeletingId(confirmDelete.id);
          try {
            await onDeleteFace(confirmDelete.id);
          } finally {
            setDeletingId(null);
          }
        }}
      />

      <Dialog
        open={Boolean(editingFace)}
        onClose={() => !savingEdit && setEditingFace(null)}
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
            <Edit color="primary" />
            <Typography variant="h6" fontWeight={800} color="primary.main">
              Editar Cadastro
            </Typography>
          </Stack>
          <IconButton size="small" onClick={() => !savingEdit && setEditingFace(null)} sx={{ color: "text.secondary" }}>
            <Close fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ px: { xs: 1, sm: 2 }, pt: 1, pb: 2 }}>
          <Stack spacing={3} alignItems="center">
            {editError && <Alert severity="error" sx={{ width: "100%", borderRadius: 2 }}>{editError}</Alert>}

            <Box sx={{ position: "relative" }}>
              <Avatar
                src={editImage}
                alt="Foto principal"
                sx={{
                  width: 96,
                  height: 96,
                  borderRadius: 3,
                  border: 2,
                  borderColor: "primary.main",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.1)",
                }}
              />
              <Tooltip title="Alterar foto principal">
                <IconButton
                  size="small"
                  onClick={() => fileInputRef.current?.click()}
                  sx={{
                    position: "absolute",
                    bottom: -6,
                    right: -6,
                    bgcolor: "primary.main",
                    color: "white",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                    "&:hover": { bgcolor: "primary.dark" },
                  }}
                >
                  <PhotoCamera sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept="image/*"
                onChange={handleMainPhotoUpload}
              />
            </Box>

            <TextField
              label="Nome Completo"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              fullWidth
              size="small"
              required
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
                  FOTOS COMPLEMENTARES ({editExtraPhotos.length})
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Tooltip title="Tirar foto complementar pela webcam">
                    <Button
                      size="small"
                      startIcon={<PhotoCamera sx={{ fontSize: "16px !important" }} />}
                      onClick={() => startEditCamera("extra")}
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
                  <Tooltip title="Carregar fotos complementares do computador">
                    <Button
                      size="small"
                      startIcon={<AddPhotoAlternate sx={{ fontSize: "16px !important" }} />}
                      onClick={() => extraPhotosInputRef.current?.click()}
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
                  ref={extraPhotosInputRef}
                  type="file"
                  hidden
                  multiple
                  accept="image/*"
                  onChange={handleExtraPhotosUpload}
                />
              </Stack>

              {editExtraPhotos.length === 0 ? (
                <Typography variant="caption" color="text.secondary" textAlign="center" sx={{ display: "block", py: 1 }}>
                  Nenhuma foto complementar cadastrada.
                </Typography>
              ) : (
                <Stack direction="row" spacing={1.2} sx={{ overflowX: "auto", py: 0.5 }}>
                  {editExtraPhotos.map((photo, idx) => (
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
                        onClick={() => setEditExtraPhotos((prev) => prev.filter((_, i) => i !== idx))}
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
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: { xs: 1, sm: 2 }, pb: 1.5, pt: 0, justifyContent: "flex-end", gap: 1 }}>
          <Button
            onClick={() => setEditingFace(null)}
            disabled={savingEdit}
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
            onClick={handleSaveEdit}
            variant="contained"
            disabled={savingEdit}
            disableElevation
            sx={{
              borderRadius: 2,
              px: 3,
              fontWeight: 600,
              textTransform: "none",
            }}
          >
            {savingEdit ? "Salvando e Recalculando..." : "Salvar Alterações"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={editCameraOpen} onClose={closeEditCamera} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Capturar Foto Complementar</DialogTitle>
        <DialogContent sx={{ textAlign: "center", p: 2 }}>
          <Box
            component="video"
            ref={editVideoRef}
            autoPlay
            playsInline
            muted
            sx={{ width: "100%", height: 260, objectFit: "cover", borderRadius: 2, bgcolor: "black" }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeEditCamera} sx={{ borderRadius: 2, textTransform: "none" }}>
            Cancelar
          </Button>
          <Button onClick={captureEditPhoto} variant="contained" sx={{ borderRadius: 2, textTransform: "none" }}>
            Capturar Foto
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
