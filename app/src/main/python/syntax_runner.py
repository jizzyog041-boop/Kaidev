"""Small execution adapter used by the Android Chaquopy runtime."""
import contextlib
import io
import os
import sys
import traceback

_cancel_requested = False


def request_cancel():
    """Ask a running script to stop at its next Python line boundary."""
    global _cancel_requested
    _cancel_requested = True


def _load_env(env_path):
    """Load a practical dotenv subset and return prior values for cleanup."""
    previous = {}
    if not os.path.isfile(env_path):
        return previous
    with open(env_path, "r", encoding="utf-8") as env_file:
        for raw_line in env_file:
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("export "):
                line = line[7:].lstrip()
            if "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip()
            if not key or not (key[0].isalpha() or key[0] == "_"):
                continue
            if not all(ch.isalnum() or ch == "_" for ch in key):
                continue
            if value and value[0:1] in ("'", '"') and value[-1:] == value[0:1]:
                value = value[1:-1]
            else:
                value = value.split(" #", 1)[0].rstrip()
            previous[key] = os.environ.get(key)
            os.environ[key] = value
    return previous


def run_source(source, filename, working_directory):
    global _cancel_requested
    _cancel_requested = False
    stdout = io.StringIO()
    stderr = io.StringIO()
    old_directory = os.getcwd()
    old_path = list(sys.path)
    previous_env = _load_env(os.path.join(working_directory, ".env"))
    os.chdir(working_directory)
    if working_directory not in sys.path:
        sys.path.insert(0, working_directory)
    namespace = {"__name__": "__main__", "__file__": filename}

    def trace_lines(frame, event, arg):
        if _cancel_requested and event == "line":
            raise KeyboardInterrupt("Execution stopped by user")
        return trace_lines

    try:
        sys.settrace(trace_lines)
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            exec(compile(source, filename, "exec"), namespace, namespace)
    except BaseException:
        traceback.print_exc(file=stderr)
    finally:
        sys.settrace(None)
        os.chdir(old_directory)
        sys.path[:] = old_path
        for key, old_value in previous_env.items():
            if old_value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = old_value

    out = stdout.getvalue()
    err = stderr.getvalue()
    if err:
        return out + err
    return out if out else "[Python finished with no output]\n"
