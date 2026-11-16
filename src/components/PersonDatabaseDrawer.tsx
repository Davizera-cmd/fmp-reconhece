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
} from "@mui/material";
import { Delete, Close, Group } from "@mui/icons-material";
import { Person } from "@/data/persons";

interface PersonDatabaseDrawerProps {
  open: boolean;
  onClose: () => void;
  persons: Person[];
  onRemovePerson: (id: string) => void;
}

export default function PersonDatabaseDrawer({
  open,
  onClose,
  persons,
  onRemovePerson,
}: PersonDatabaseDrawerProps) {
  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: { xs: 300, sm: 360 }, p: 3, display: "flex", flexDirection: "column", height: "100%" }}>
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

        <Divider sx={{ mb: 2 }} />

        <Box sx={{ flex: 1, overflowY: "auto" }}>
          {persons.length === 0 ? (
            <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 4 }}>
              Nenhum rosto cadastrado no sistema.
            </Typography>
          ) : (
            <List disablePadding>
              {persons.map((person) => (
                <ListItem
                  key={person.id}
                  secondaryAction={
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
                  }
                  sx={{ borderBottom: 1, borderColor: "divider", py: 1.5 }}
                >
                  <ListItemAvatar>
                    <Avatar src={person.imageSrc} alt={person.name} sx={{ width: 44, height: 44 }} />
                  </ListItemAvatar>
                  <ListItemText
                    primary={<Typography variant="body2" fontWeight="bold">{person.name}</Typography>}
                    secondary={<Typography variant="caption" color="text.secondary">{person.registeredAt || "Recente"}</Typography>}
                  />
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </Box>
    </Drawer>
  );
}
