package com.syntaxcode.ide

import android.content.Context
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.chaquo.python.Python
import com.chaquo.python.android.AndroidPlatform
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.nio.charset.StandardCharsets
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicReference
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Native bridge for real workspace operations and process execution.
 * Shell commands run as the normal Android application UID (no root access).
 */
class AndroidBridge(
    private val context: Context,
    private val webView: WebView
) {
    private val workspaceHome = File(context.filesDir, "syntax-workspaces")
    private val prefs = context.getSharedPreferences("syntax-workspace", Context.MODE_PRIVATE)
    private val executor = Executors.newCachedThreadPool()
    private val runningProcess = AtomicReference<Process?>(null)
    private val pythonRunning = AtomicBoolean(false)
    private val shellRunning = AtomicBoolean(false)
    @Volatile private var terminalWorkingDirectory: File? = null

    init {
        workspaceHome.mkdirs()
        val initial = File(workspaceHome, "Workspace")
        if (!initial.exists()) initial.mkdirs() // Empty workspace only; no sample files.
        if (prefs.getString("active_project", null) == null) {
            prefs.edit().putString("active_project", "Workspace").apply()
        }
    }

    private fun activeProjectName(): String = prefs.getString("active_project", "Workspace") ?: "Workspace"

    private fun activeRoot(): File {
        val name = activeProjectName()
        val folder = File(workspaceHome, name).canonicalFile
        if (!folder.path.startsWith(workspaceHome.canonicalPath + File.separator)) {
            throw IllegalArgumentException("Invalid workspace location")
        }
        if (!folder.exists()) folder.mkdirs()
        return folder
    }

    private fun resolve(relativePath: String): File {
        val root = activeRoot().canonicalFile
        val candidate = File(root, relativePath.trimStart('/', '\\')).canonicalFile
        require(candidate.path == root.path || candidate.path.startsWith(root.path + File.separator)) {
            "Path is outside the active workspace"
        }
        require(candidate != root) { "The workspace root cannot be changed this way" }
        return candidate
    }

    private fun result(block: () -> JSONObject): String = try {
        block().put("ok", true).toString()
    } catch (e: Exception) {
        JSONObject().put("ok", false).put("error", e.message ?: "Operation failed").toString()
    }

    @JavascriptInterface
    fun projectName(): String = activeProjectName()

    @JavascriptInterface
    fun projectList(): String {
        val array = JSONArray()
        workspaceHome.listFiles()?.filter { it.isDirectory }?.sortedBy { it.name.lowercase() }?.forEach {
            array.put(JSONObject().put("name", it.name).put("active", it.name == activeProjectName()))
        }
        return array.toString()
    }

    @JavascriptInterface
    fun createProject(name: String): String = result {
        val clean = name.trim()
        require(clean.matches(Regex("[A-Za-z0-9][A-Za-z0-9._ -]{0,47}"))) {
            "Use 1–48 letters, numbers, spaces, dots, underscores or hyphens."
        }
        val target = File(workspaceHome, clean).canonicalFile
        require(target.parentFile == workspaceHome.canonicalFile) { "Invalid project name" }
        require(!target.exists()) { "A project with that name already exists." }
        require(target.mkdirs()) { "Could not create project folder." }
        prefs.edit().putString("active_project", clean).apply()
        terminalWorkingDirectory = null
        JSONObject().put("project", clean)
    }

    @JavascriptInterface
    fun openProject(name: String): String = result {
        val target = File(workspaceHome, name).canonicalFile
        require(target.parentFile == workspaceHome.canonicalFile && target.isDirectory) { "Project not found" }
        prefs.edit().putString("active_project", target.name).apply()
        terminalWorkingDirectory = null
        JSONObject().put("project", target.name)
    }

    @JavascriptInterface
    fun listFiles(): String = result {
        val entries = JSONArray()
        appendFiles(activeRoot(), activeRoot(), entries)
        JSONObject().put("files", entries)
    }

    private fun appendFiles(root: File, folder: File, output: JSONArray) {
        folder.listFiles()?.sortedWith(compareBy<File> { !it.isDirectory }.thenBy { it.name.lowercase() })?.forEach { file ->
            val canonical = file.canonicalFile
            // Do not follow symlinks: a workspace link must not expose files outside the project.
            if (canonical.path != file.absoluteFile.path) return@forEach
            if (!canonical.path.startsWith(root.canonicalPath + File.separator)) return@forEach
            val rel = canonical.path.removePrefix(root.canonicalPath + File.separator).replace(File.separatorChar, '/')
            output.put(
                JSONObject()
                    .put("name", file.name)
                    .put("path", rel)
                    .put("directory", file.isDirectory)
                    .put("size", if (file.isFile) file.length() else 0L)
            )
            if (file.isDirectory) appendFiles(root, file, output)
        }
    }

    @JavascriptInterface
    fun readFile(path: String): String = result {
        val file = resolve(path)
        require(file.isFile) { "File does not exist" }
        require(file.length() <= 8L * 1024L * 1024L) { "This starter editor limits text files to 8 MB." }
        val text = file.readText(StandardCharsets.UTF_8)
        JSONObject().put("content", text).put("path", path)
    }

    @JavascriptInterface
    fun saveFile(path: String, content: String): String = result {
        val file = resolve(path)
        require(content.toByteArray(StandardCharsets.UTF_8).size <= 8 * 1024 * 1024) { "File is larger than the 8 MB editor limit." }
        file.parentFile?.mkdirs()
        file.writeText(content, StandardCharsets.UTF_8)
        JSONObject().put("path", path).put("bytes", file.length())
    }

    @JavascriptInterface
    fun createEntry(path: String, directory: Boolean): String = result {
        val file = resolve(path)
        require(!file.exists()) { "An item with this name already exists." }
        file.parentFile?.mkdirs()
        val created = if (directory) file.mkdirs() else file.createNewFile()
        require(created) { "Could not create item." }
        JSONObject().put("path", path).put("directory", directory)
    }

    @JavascriptInterface
    fun renameEntry(path: String, newName: String): String = result {
        val old = resolve(path)
        require(old.exists()) { "Item not found" }
        val clean = newName.trim()
        require(clean.isNotEmpty() && clean !in listOf(".", "..") && !clean.contains('/') && !clean.contains('\\')) {
            "Enter a valid name."
        }
        val target = File(old.parentFile, clean)
        require(!target.exists()) { "An item with that name already exists." }
        require(old.renameTo(target)) { "Rename failed." }
        JSONObject().put("path", path).put("newPath", target.relativeTo(activeRoot()).path.replace(File.separatorChar, '/'))
    }

    @JavascriptInterface
    fun deleteEntry(path: String): String = result {
        val target = resolve(path)
        require(target.exists()) { "Item not found" }
        fun remove(file: File): Boolean {
            // Delete a symlink itself but never recurse through its target.
            val isLink = file.canonicalFile.path != file.absoluteFile.path
            if (file.isDirectory && !isLink) file.listFiles()?.forEach { if (!remove(it)) return false }
            return file.delete()
        }
        require(remove(target)) { "Delete failed." }
        JSONObject().put("deleted", path)
    }

    @JavascriptInterface
    fun hasEnvFile(): Boolean = File(activeRoot(), ".env").isFile

    @JavascriptInterface
    fun runtimeInfo(): String {
        val python = try {
            if (!Python.isStarted()) Python.start(AndroidPlatform(context.applicationContext))
            Python.getInstance().getModule("sys").get("version").toString().substringBefore("\n")
        } catch (_: Exception) {
            "Unavailable"
        }
        return JSONObject()
            .put("python", python)
            .put("node", "Not integrated in this build")
            .put("shell", "/system/bin/sh (app sandbox)")
            .toString()
    }

    @JavascriptInterface
    fun runPython(path: String) {
        val file = try { resolve(path) } catch (e: Exception) {
            emit("[SynTax] ${e.message}\n", "error")
            return
        }
        if (!file.isFile) {
            emit("[SynTax] Python file not found: $path\n", "error")
            return
        }
        if (!pythonRunning.compareAndSet(false, true)) {
            emit("[Python is already running]\n", "error")
            return
        }
        executor.execute {
            emit("\n$ python ${file.name}\n", "info")
            try {
                if (!Python.isStarted()) Python.start(AndroidPlatform(context.applicationContext))
                val source = file.readText(StandardCharsets.UTF_8)
                val result = Python.getInstance().getModule("syntax_runner")
                    .callAttr("run_source", source, file.absolutePath, activeRoot().absolutePath)
                    .toString()
                emit(result, "normal")
            } catch (e: Exception) {
                emit("${e.message ?: e.javaClass.simpleName}\n", "error")
            } finally {
                pythonRunning.set(false)
                emit("[Python process finished]\n", "info")
            }
        }
    }

    @JavascriptInterface
    fun runCommand(command: String) {
        val trimmed = command.trim()
        if (trimmed.isEmpty()) return
        if (trimmed.length > 4096) {
            emit("Command exceeds the 4096 character limit.\n", "error")
            return
        }
        val pythonMatch = Regex("^(python|python3)\\s+(.+)$").matchEntire(trimmed)
        if (pythonMatch != null) {
            val target = pythonMatch.groupValues[2].trim().trim('"', '\'')
            runPython(target)
            return
        }
        if (trimmed == "cd" || trimmed.startsWith("cd ")) {
            try {
                val requested = trimmed.removePrefix("cd").trim().trim('"', '\'').ifEmpty { activeRoot().absolutePath }
                val current = terminalWorkingDirectory ?: activeRoot()
                val requestedFile = File(requested)
                val destination = (if (requestedFile.isAbsolute) requestedFile else File(current, requested)).canonicalFile
                val root = activeRoot().canonicalFile
                require(destination.path == root.path || destination.path.startsWith(root.path + File.separator)) { "cd is limited to the active project." }
                require(destination.isDirectory) { "Directory not found: $requested" }
                terminalWorkingDirectory = destination
                emit(destination.absolutePath + "\n", "success")
            } catch (e: Exception) {
                emit("cd: ${e.message}\n", "error")
            }
            return
        }
        if (trimmed.startsWith("npm ") || trimmed == "npm" || trimmed.startsWith("pip ") || trimmed == "pip") {
            emit("This Android build does not bundle npm or a pip command-line tool yet. Python execution is available through the Run action; package installation is not enabled.\n", "error")
            return
        }

        if (!shellRunning.compareAndSet(false, true)) {
            emit("[A shell command is already running. Stop it before starting another.]\n", "error")
            return
        }
        executor.execute {
            emit("\n$ $trimmed\n", "info")
            try {
                val process = ProcessBuilder("/system/bin/sh", "-c", trimmed)
                    .directory(terminalWorkingDirectory ?: activeRoot())
                    .redirectErrorStream(true)
                    .apply {
                        environment()["HOME"] = context.filesDir.absolutePath
                    }
                    .start()
                runningProcess.set(process)
                process.inputStream.bufferedReader().useLines { lines ->
                    lines.forEach { emit(it + "\n", "normal") }
                }
                val code = process.waitFor()
                emit("[process exited with code $code]\n", if (code == 0) "success" else "error")
            } catch (e: Exception) {
                emit("[terminal error] ${e.message ?: e.javaClass.simpleName}\n", "error")
            } finally {
                runningProcess.set(null)
                shellRunning.set(false)
            }
        }
    }

    @JavascriptInterface
    fun stopProcess() {
        runningProcess.getAndSet(null)?.let { process ->
            process.destroy()
            if (process.isAlive) process.destroyForcibly()
            emit("\n[process stopped]\n", "info")
        }
        if (pythonRunning.get()) {
            executor.execute {
                try {
                    Python.getInstance().getModule("syntax_runner").callAttr("request_cancel")
                    emit("[Python cancellation requested]\n", "info")
                } catch (e: Exception) {
                    emit("[Python stop error] ${e.message}\n", "error")
                }
            }
        }
    }

    private fun emit(message: String, kind: String) {
        val payload = JSONObject.quote(message)
        val type = JSONObject.quote(kind)
        webView.post {
            webView.evaluateJavascript("window.onNativeOutput && window.onNativeOutput($payload, $type);", null)
        }
    }
}
