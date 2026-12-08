import * as React from "react";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  FluentProvider,
  MessageBar,
  MessageBarBody,
  Text,
  Title3,
  makeStyles,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import { createHostAction } from "@recpos/shared-core";

export interface ScalePhotoCaptureProps {
  expectedGrossWeightLb: number;
  binNumber: string;
  existingPhotoUrl?: string;
  onPhotoConfirmed: (photoDataUrl: string, actionJson: string) => void;
}

const useStyles = makeStyles({
  root: {
    padding: "16px",
    backgroundColor: tokens.colorNeutralBackground2,
    minHeight: "100%",
    boxSizing: "border-box",
  },
  card: {
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "14px",
    maxWidth: "720px",
    margin: "0 auto",
  },
  metaRow: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    alignItems: "center",
  },
  previewBox: {
    border: `2px dashed ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusLarge,
    padding: "16px",
    textAlign: "center",
    backgroundColor: tokens.colorNeutralBackground1,
  },
  img: {
    maxWidth: "100%",
    maxHeight: "340px",
    objectFit: "contain",
    borderRadius: tokens.borderRadiusMedium,
  },
  actions: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    flexWrap: "wrap",
  },
});

export const ScalePhotoCaptureApp: React.FC<ScalePhotoCaptureProps> = (props) => {
  const styles = useStyles();
  const [photoDataUrl, setPhotoDataUrl] = React.useState<string>(props.existingPhotoUrl ?? "");
  const [capturedAt, setCapturedAt] = React.useState<string>("");
  const [matchesDisplay, setMatchesDisplay] = React.useState<boolean>(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoDataUrl(reader.result);
        setCapturedAt(new Date().toISOString());
        setMatchesDisplay(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirm = (): void => {
    if (!photoDataUrl || !matchesDisplay) return;
    const action = createHostAction("SCALE_PHOTO_CONFIRMED", {
      binNumber: props.binNumber,
      expectedGrossWeightLb: props.expectedGrossWeightLb,
      capturedAt: capturedAt || new Date().toISOString(),
      photoDataUrl,
    });
    props.onPhotoConfirmed(photoDataUrl, JSON.stringify(action));
  };

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        <Card className={styles.card}>
          <Title3>Mandatory Scale-Weight Photograph Verification</Title3>
          <div className={styles.metaRow}>
            <Badge appearance="filled" color="brand" size="large">
              Bin: {props.binNumber || "Unassigned"}
            </Badge>
            <Badge appearance="filled" color="informative" size="large">
              Entered Gross Weight: {props.expectedGrossWeightLb.toFixed(2)} lb
            </Badge>
            {capturedAt && (
              <Badge appearance="tint" color="success">
                Captured {new Date(capturedAt).toLocaleTimeString()}
              </Badge>
            )}
          </div>

          <div className={styles.previewBox}>
            {photoDataUrl ? (
              <img src={photoDataUrl} alt="Platform scale reading" className={styles.img} />
            ) : (
              <Text>
                Take a clear photograph showing the platform scale digital display and loaded bin.
              </Text>
            )}
            <div style={{ marginTop: "12px" }}>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
              />
            </div>
          </div>

          {!photoDataUrl && (
            <MessageBar intent="warning">
              <MessageBarBody>
                Every aluminum purchase requires an auditable scale photograph prior to cash payout.
              </MessageBarBody>
            </MessageBar>
          )}

          <Checkbox
            checked={matchesDisplay}
            disabled={!photoDataUrl}
            onChange={(_, d) => setMatchesDisplay(Boolean(d.checked))}
            label={`Confirmed: Scale reading in photograph clearly matches ${props.expectedGrossWeightLb.toFixed(2)} lb`}
          />

          <div className={styles.actions}>
            <Button
              appearance="secondary"
              disabled={!photoDataUrl}
              onClick={() => {
                setPhotoDataUrl("");
                setMatchesDisplay(false);
              }}
            >
              Retake Photo
            </Button>
            <Button
              appearance="primary"
              disabled={!photoDataUrl || !matchesDisplay}
              onClick={handleConfirm}
            >
              Attach Verified Scale Photo
            </Button>
          </div>
        </Card>
      </div>
    </FluentProvider>
  );
};
