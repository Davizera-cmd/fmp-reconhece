import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Stack,
  Chip,
  Box,
  CircularProgress,
  InputAdornment,
  IconButton,
  Card,
  CardContent,
  Avatar,
} from "@mui/material";
import { Search, Clear, HowToReg, PendingActions, Close } from "@mui/icons-material";

interface PublicStatusItem {
  name: string;
  status: "pendente" | "aprovado";
  createdAt?: string;
}

interface PublicStatusDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PublicStatusDialog({ open, onClose }: PublicStatusDialogProps) {
  const [list, setList] = useState<PublicStatusItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (open) {
      setLoading(true);
      fetch("/api/status")
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => setList(data))
        .catch(() => setList([]))
        .finally(() => setLoading(false));
    }
  }, [open]);

  const filtered = useMemo(() => {
    return list.filter((item) =>
      item.name.toLowerCase().includes(search.toLowerCase().trim())
    );
  }, [list, search]);

  const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
        },
      }}
    >
      <DialogTitle
        sx={{
          fontWeight: 800,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          color: "primary.main",
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <HowToReg sx={{ color: "primary.main" }} />
          <Typography variant="h6" fontWeight={800} sx={{ color: "primary.main" }}>
            Consultar Status
          </Typography>
        </Stack>
        <IconButton size="small" onClick={onClose} sx={{ color: "text.secondary" }}>
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, lineHeight: 1.45 }}>
          Acompanhe o andamento da sua solicitação. Por privacidade, as fotografias e vetores não são exibidos aqui.
        </Typography>

        <TextField
          placeholder="Pesquisar por nome..."
          size="small"
          fullWidth
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" sx={{ color: "text.secondary" }} />
              </InputAdornment>
            ),
            endAdornment: search ? (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setSearch("")}>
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

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
            <CircularProgress size={34} color="primary" />
          </Box>
        ) : filtered.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 5 }}>
            <Typography variant="body2" color="text.secondary">
              {search ? "Nenhum cadastro encontrado para essa busca." : "Nenhum cadastro registrado ainda."}
            </Typography>
          </Box>
        ) : (
          <Stack spacing={1.2} sx={{ maxHeight: 320, overflowY: "auto", pr: 0.5 }}>
            {filtered.map((item, idx) => (
              <Card
                key={idx}
                elevation={0}
                sx={{
                  borderRadius: 2.5,
                  bgcolor: "action.hover",
                  transition: "background-color 0.2s ease",
                  "&:hover": { bgcolor: "action.selected" },
                }}
              >
                <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5}>
                    <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                      <Avatar
                        sx={{
                          width: 38,
                          height: 38,
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          bgcolor: item.status === "aprovado" ? "primary.main" : "warning.main",
                          color: "white",
                        }}
                      >
                        {getInitials(item.name)}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle2" fontWeight={700} noWrap>
                          {item.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {item.status === "aprovado" ? "Cadastro Aprovado" : "Aguardando Aprovação"}
                        </Typography>
                      </Box>
                    </Stack>
                    <Chip
                      icon={
                        item.status === "aprovado" ? (
                          <HowToReg sx={{ fontSize: "16px !important" }} />
                        ) : (
                          <PendingActions sx={{ fontSize: "16px !important" }} />
                        )
                      }
                      label={item.status === "aprovado" ? "Aprovado" : "Pendente"}
                      color={item.status === "aprovado" ? "success" : "warning"}
                      size="small"
                      sx={{ fontWeight: 600, height: 24, borderRadius: 1.5 }}
                    />
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          onClick={onClose}
          variant="contained"
          disableElevation
          sx={{
            borderRadius: 2,
            px: 3,
            fontWeight: 600,
            textTransform: "none",
          }}
        >
          Fechar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
