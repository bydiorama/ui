import { Toast, useToast } from "@/ui/toast";
import { Button } from "@/ui/button";

function Notify() {
  const toast = useToast();
  return (
    <Button
      variant="outline"
      onClick={() =>
        toast.promise(new Promise((resolve) => setTimeout(resolve, 1600)), {
          loading: "Saving draft…",
          success: {
            title: "Draft saved",
            description: "Your changes are ready to review.",
          },
          error: "The draft could not be saved.",
        })
      }
    >
      Save draft
    </Button>
  );
}
export function Example() {
  return (
    <Toast.Provider>
      <Notify />
      <Toast.Viewport
        label="Preview notifications"
        dismissLabel="Dismiss notification"
      />
    </Toast.Provider>
  );
}
