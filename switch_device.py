import sys
import json
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
CONFIG_PATH = ROOT_DIR / "config.json"

def get_current_device():
    if CONFIG_PATH.is_file():
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
                return str(data.get("device", "cpu")).lower()
        except Exception:
            pass
    return "cpu"

def set_device(target_device: str):
    target = target_device.strip().lower()
    if target in {"gpu", "cuda"}:
        dev = "gpu"
    elif target == "cpu":
        dev = "cpu"
    else:
        print(f"Unknown device '{target}'. Please specify 'cpu' or 'gpu'.")
        return

    data = {
        "device": dev,
        "_comment": "Select computation device: 'gpu' (or 'cuda') for NVIDIA GPU acceleration, or 'cpu' for CPU processing."
    }

    with open(CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

    print(f"\n=======================================================")
    print(f"  AskCampus Computation Device switched to: {dev.upper()}")
    print(f"  Configuration saved in: {CONFIG_PATH.name}")
    print(f"=======================================================")

    # Test CUDA availability if switched to GPU
    try:
        import torch
        cuda_ok = torch.cuda.is_available()
        if dev == "gpu":
            if cuda_ok:
                gpu_name = torch.cuda.get_device_name(0)
                print(f"  NVIDIA GPU Detected: {gpu_name}")
                print(f"  CUDA Acceleration: ACTIVE")
            else:
                print("  Notice: CUDA was not detected by PyTorch; will fall back to CPU if run.")
        else:
            print("  Running in CPU-only mode.")
    except Exception:
        pass
    print()

if __name__ == "__main__":
    if len(sys.argv) > 1:
        target = sys.argv[1]
    else:
        current = get_current_device()
        target = "cpu" if current in {"gpu", "cuda"} else "gpu"
        print(f"No device specified. Toggling from {current.upper()} to {target.upper()}...")
    set_device(target)

