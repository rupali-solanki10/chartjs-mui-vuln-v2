import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Container from "@mui/material/Container";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Button from "@mui/material/Button";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Chip from "@mui/material/Chip";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { usePreferences } from "../context/usePreferences";
import type { ThemeMode, Density } from "../context/usePreferences";

export default function Preferences() {
  const { preferences, setTheme, setDensity, resetPreferences } = usePreferences();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <IconButton color="inherit" component={RouterLink} to="/" sx={{ mr: 2 }}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Preferences
          </Typography>
        </Toolbar>
      </AppBar>

      <Container sx={{ mt: 3, mb: 4, maxWidth: 720 }}>
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="subtitle1" gutterBottom>
              Theme
            </Typography>
            <ToggleButtonGroup
              exclusive
              value={preferences.theme}
              onChange={(_e, v: ThemeMode | null) => v && setTheme(v)}
              size="small"
            >
              <ToggleButton value="light">Light</ToggleButton>
              <ToggleButton value="dark">Dark</ToggleButton>
              <ToggleButton value="system">System</ToggleButton>
            </ToggleButtonGroup>
          </CardContent>
        </Card>

        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="subtitle1" gutterBottom>
              Table density
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Controls row height in the vulnerability tables.
            </Typography>
            <ToggleButtonGroup
              exclusive
              value={preferences.density}
              onChange={(_e, v: Density | null) => v && setDensity(v)}
              size="small"
            >
              <ToggleButton value="comfortable">Comfortable</ToggleButton>
              <ToggleButton value="compact">Compact</ToggleButton>
            </ToggleButtonGroup>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="subtitle1" gutterBottom>
              Reset
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Clears theme and density back to defaults.
            </Typography>
            {confirmReset ? (
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip label="This can't be undone" size="small" color="warning" />
                <Button
                  size="small"
                  color="error"
                  variant="contained"
                  onClick={() => {
                    resetPreferences();
                    setConfirmReset(false);
                  }}
                >
                  Confirm reset
                </Button>
                <Button size="small" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
              </Stack>
            ) : (
              <Button size="small" color="error" onClick={() => setConfirmReset(true)}>
                Reset preferences
              </Button>
            )}
          </CardContent>
        </Card>
      </Container>
    </>
  );
}
