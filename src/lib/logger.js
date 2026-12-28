const colors = {
    info: "\x1b[36m",    // cyan
    success: "\x1b[32m", // green
    warn: "\x1b[33m",    // yellow
    error: "\x1b[31m"    // red
};

const reset = "\x1b[0m";

function write(level, message, details) {
    const color = colors[level] || "";
    const prefix = `${color}[${level.toUpperCase()}]${reset}`;

    console[level === "success" ? "info" : level](
        prefix,
        message,
        ...(details === undefined ? [] : [details])
    );
}

module.exports = {
    info: (message, details) => write("info", message, details),
    success: (message, details) => write("success", message, details),
    warn: (message, details) => write("warn", message, details),
    error: (message, details) => write("error", message, details)
};