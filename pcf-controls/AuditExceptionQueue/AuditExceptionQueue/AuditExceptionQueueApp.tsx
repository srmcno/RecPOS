import * as React from "react";
import {
  Badge,
  Button,
  Card,
  FluentProvider,
  MessageBar,
  MessageBarBody,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Title3,
  makeStyles,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import {
  AuditExceptionItem,
  CanTransactionRecord,
  UserRole,
  buildDailyAuditExceptions,
  createHostAction,
} from "@recpos/shared-core";

export interface AuditExceptionQueueProps {
  dayTransactions: CanTransactionRecord[];
  userRole: UserRole;
  currentUserName: string;
  onEmitAction: (actionJson: string) => void;
}

const useStyles = makeStyles({
  root: {
    padding: "16px",
    backgroundColor: tokens.colorNeutralBackground2,
    boxSizing: "border-box",
  },
  card: {
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "8px",
  },
});

export const AuditExceptionQueueApp: React.FC<AuditExceptionQueueProps> = (props) => {
  const styles = useStyles();
  const isSupervisor = props.userRole === "supervisor" || props.userRole === "manager";
  const [resolvedIds, setResolvedIds] = React.useState<string[]>([]);

  const exceptions = React.useMemo(
    () => buildDailyAuditExceptions(props.dayTransactions),
    [props.dayTransactions]
  );

  const handleMarkReviewed = (item: AuditExceptionItem): void => {
    setResolvedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    props.onEmitAction(
      JSON.stringify(
        createHostAction("EXCEPTION_REVIEWED", {
          exceptionId: item.id,
          transactionNumber: item.transactionNumber,
          category: item.category,
          reviewedBy: props.currentUserName,
          reviewedAt: new Date().toISOString(),
        })
      )
    );
  };

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        <Card className={styles.card}>
          <div className={styles.header}>
            <Title3>Daily Compliance &amp; Fraud Exception Queue</Title3>
            <Badge
              appearance="filled"
              color={exceptions.length === 0 ? "success" : "warning"}
              size="large"
            >
              {exceptions.length} Flagged Item(s)
            </Badge>
          </div>

          {exceptions.length === 0 ? (
            <MessageBar intent="success">
              <MessageBarBody>
                All daily compliance checks passed: zero missing scale photos, zero unresolved
                overrides/voids, zero duplicate license plates, and all loads secured.
              </MessageBarBody>
            </MessageBar>
          ) : (
            <Table size="small">
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Severity</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Transaction #</TableHeaderCell>
                  <TableHeaderCell>Plate / Customer</TableHeaderCell>
                  <TableHeaderCell>Details</TableHeaderCell>
                  <TableHeaderCell>Amount</TableHeaderCell>
                  <TableHeaderCell>Action</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exceptions.map((ex) => {
                  const isResolved = resolvedIds.includes(ex.id);
                  return (
                    <TableRow key={ex.id}>
                      <TableCell>
                        <Badge
                          appearance="filled"
                          color={ex.severity === "Critical" ? "danger" : "warning"}
                        >
                          {ex.severity}
                        </Badge>
                      </TableCell>
                      <TableCell>{ex.category}</TableCell>
                      <TableCell>{ex.transactionNumber}</TableCell>
                      <TableCell>
                        <Text weight="semibold">{ex.vehicleLicensePlate}</Text> — {ex.customerName}
                      </TableCell>
                      <TableCell>{ex.summary}</TableCell>
                      <TableCell>${ex.amount.toFixed(2)}</TableCell>
                      <TableCell>
                        {isResolved ? (
                          <Badge appearance="tint" color="success">
                            Reviewed
                          </Badge>
                        ) : (
                          <Button
                            size="small"
                            appearance="secondary"
                            disabled={!isSupervisor}
                            onClick={() => handleMarkReviewed(ex)}
                          >
                            Mark Reviewed
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>
    </FluentProvider>
  );
};
