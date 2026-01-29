import { useState, useEffect } from "react";
import { RefreshCw, Download, CheckCircle, AlertCircle, Loader2, FolderOpen } from "lucide-react";
import { Button } from "src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "src/components/ui/card";
import { ScrollArea } from "src/components/ui/scroll-area";

interface UpdateStatus {
  status:
    | "idle"
    | "checking"
    | "available"
    | "not-available"
    | "downloading"
    | "downloaded"
    | "error";
  info?: { version: string };
  progress?: number;
  error?: string;
}

export function SettingsView() {
  const [version, setVersion] = useState<string>("");
  const [updatePath, setUpdatePath] = useState<string>("");
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({ status: "idle" });

  useEffect(() => {
    window.electron.updater.getVersion().then(setVersion);
    window.electron.updater.getUpdatePath().then(setUpdatePath);

    const unsubscribe = window.electron.updater.onStatus((status) => {
      setUpdateStatus(status as UpdateStatus);
    });

    return unsubscribe;
  }, []);

  const handleCheckUpdate = async () => {
    setUpdateStatus({ status: "checking" });
    await window.electron.updater.check();
  };

  const handleDownloadUpdate = async () => {
    await window.electron.updater.download();
  };

  const handleInstallUpdate = () => {
    window.electron.updater.install();
  };

  const getStatusIcon = () => {
    switch (updateStatus.status) {
      case "checking":
      case "downloading":
        return <Loader2 className="h-4 w-4 animate-spin" />;
      case "available":
        return <Download className="h-4 w-4" />;
      case "downloaded":
        return <CheckCircle className="h-4 w-4 text-chart-3" />;
      case "error":
        return <AlertCircle className="h-4 w-4 text-destructive" />;
      case "not-available":
        return <CheckCircle className="h-4 w-4 text-chart-3" />;
      default:
        return <RefreshCw className="h-4 w-4" />;
    }
  };

  const getStatusText = () => {
    switch (updateStatus.status) {
      case "checking":
        return "Checking for updates...";
      case "available":
        return `Update available: v${updateStatus.info?.version}`;
      case "not-available":
        return "You are on the latest version";
      case "downloading":
        return `Downloading... ${Math.round(updateStatus.progress || 0)}%`;
      case "downloaded":
        return "Update ready to install";
      case "error":
        return `Error: ${updateStatus.error}`;
      default:
        return "Check for updates";
    }
  };

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">App preferences and updates</p>
        </div>

        <Card>
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-base font-medium">About</CardTitle>
            <CardDescription>iMessage Stats Desktop App</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-muted-foreground">Version</span>
              <span className="text-sm font-medium font-mono">v{version}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-muted-foreground">Platform</span>
              <span className="text-sm font-medium">macOS</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-base font-medium">Updates</CardTitle>
            <CardDescription>Manage app updates locally</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getStatusIcon()}
                <span className="text-sm">{getStatusText()}</span>
              </div>

              {updateStatus.status === "idle" && (
                <Button size="sm" variant="outline" onClick={handleCheckUpdate}>
                  Check for Updates
                </Button>
              )}

              {updateStatus.status === "available" && (
                <Button size="sm" onClick={handleDownloadUpdate}>
                  Download Update
                </Button>
              )}

              {updateStatus.status === "downloaded" && (
                <Button size="sm" onClick={handleInstallUpdate}>
                  Install & Restart
                </Button>
              )}

              {(updateStatus.status === "not-available" || updateStatus.status === "error") && (
                <Button size="sm" variant="outline" onClick={handleCheckUpdate}>
                  Check Again
                </Button>
              )}
            </div>

            {updateStatus.status === "downloading" && (
              <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${updateStatus.progress || 0}%` }}
                />
              </div>
            )}

            <div className="pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground mb-2">Local update directory:</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-muted px-2 py-1 rounded font-mono truncate">
                  {updatePath}
                </code>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    // Open in Finder
                    window.open(`file://${updatePath}`);
                  }}
                >
                  <FolderOpen className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Place new releases here and the app will detect them automatically.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-base font-medium">Release Workflow</CardTitle>
            <CardDescription>How to create and publish local updates</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ol className="space-y-3 text-sm">
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                  1
                </span>
                <div>
                  <p className="font-medium">Bump version</p>
                  <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                    pnpm version:bump patch
                  </code>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                  2
                </span>
                <div>
                  <p className="font-medium">Build and publish locally</p>
                  <code className="text-xs bg-muted px-1.5 py-0.5 rounded">pnpm release:local</code>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                  3
                </span>
                <div>
                  <p className="font-medium">Check for updates</p>
                  <p className="text-muted-foreground">
                    The app will detect the new version and prompt to update
                  </p>
                </div>
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  );
}
