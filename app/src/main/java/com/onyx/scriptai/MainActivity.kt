package com.onyx.scriptai

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.platform.LocalContext
import java.io.File

private val Ink = Color(0xFF090A0D)
private val Panel = Color(0xFF15171D)
private val Red = Color(0xFFFF334F)
private val Muted = Color(0xFF9BA0AA)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { OnyxApp() }
    }
}

@Composable
fun OnyxApp() {
    val context = LocalContext.current
    var prompt by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("-- Your generated Lua script appears here.") }
    var status by remember { mutableStateOf("OFFLINE • LOCAL MODE") }
    var tab by remember { mutableStateOf("Builder") }
    MaterialTheme(colorScheme = darkColorScheme(primary = Red, background = Ink, surface = Panel)) {
        Column(Modifier.fillMaxSize().background(Ink).padding(18.dp)) {
            Text("ONYX", color = Red, fontSize = 14.sp, fontWeight = FontWeight.Black, letterSpacing = 4.sp)
            Text("SCRIPT AI", color = Color.White, fontSize = 30.sp, fontWeight = FontWeight.ExtraBold)
            Text(status, color = Muted, fontSize = 11.sp)
            Spacer(Modifier.height(18.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Builder", "Editor", "Library").forEach { item ->
                    FilterChip(selected = tab == item, onClick = { tab = item }, label = { Text(item) })
                }
            }
            Spacer(Modifier.height(14.dp))
            when (tab) {
                "Builder" -> {
                    Text("DESCRIBE YOUR SCRIPT", color = Muted, fontSize = 11.sp)
                    OutlinedTextField(prompt, { prompt = it }, modifier = Modifier.fillMaxWidth().height(125.dp),
                        placeholder = { Text("Example: create a part when a player touches a button") })
                    Spacer(Modifier.height(10.dp))
                    Button(onClick = {
                        code = OfflineBuilder.generate(prompt)
                        status = "GENERATED LOCALLY • NO NETWORK"
                        tab = "Editor"
                    }, modifier = Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = Red)) {
                        Text("GENERATE LUA")
                    }
                }
                "Editor" -> {
                    Text("LUA EDITOR", color = Muted, fontSize = 11.sp)
                    OutlinedTextField(code, { code = it }, modifier = Modifier.fillMaxWidth().weight(1f),
                        textStyle = androidx.compose.ui.text.TextStyle(color = Color(0xFFE6E8EC), fontSize = 13.sp))
                    Button(onClick = {
                        val dir = File(context.filesDir, "scripts").apply { mkdirs() }
                        File(dir, "script-${System.currentTimeMillis()}.lua").writeText(code)
                        status = "SAVED ON DEVICE"
                    }, modifier = Modifier.fillMaxWidth()) { Text("SAVE SCRIPT") }
                }
                else -> {
                    Text("SAVED SCRIPTS", color = Muted, fontSize = 11.sp)
                    val scripts = remember { mutableStateListOf<File>().also { list ->
                        File(context.filesDir, "scripts").listFiles()?.filter { it.extension == "lua" }?.forEach(list::add)
                    } }
                    if (scripts.isEmpty()) Text("No saved scripts yet.", color = Muted)
                    scripts.forEach { file ->
                        Card(Modifier.fillMaxWidth().padding(vertical = 4.dp), colors = CardDefaults.cardColors(containerColor = Panel),
                            onClick = { code = file.readText(); tab = "Editor" }) {
                            Text(file.name, Modifier.padding(14.dp), color = Color.White)
                        }
                    }
                }
            }
            Spacer(Modifier.height(12.dp))
            Text("Scripts are for your own Roblox Studio experiences. This starter build uses offline templates; a true local language model still needs model weights installed on-device.", color = Muted, fontSize = 11.sp)
        }
    }
}

private object OfflineBuilder {
    fun generate(raw: String): String {
        val p = raw.lowercase()
        return when {
            p.isBlank() -> "-- Describe what you want to build.\n"
            ("part" in p || "block" in p) && ("touch" in p || "button" in p) ->
                """-- Server Script: create a part when a player touches a trigger.
local trigger = script.Parent

trigger.Touched:Connect(function(hit)
    local character = hit.Parent
    local humanoid = character and character:FindFirstChildOfClass("Humanoid")
    if not humanoid then return end

    local part = Instance.new("Part")
    part.Name = "CreatedPart"
    part.Size = Vector3.new(4, 1, 4)
    part.Position = trigger.Position + Vector3.new(0, 3, 0)
    part.Anchored = true
    part.Parent = workspace
end)
"""
            "leaderstats" in p || "leaderboard" in p ->
                """-- Server Script: basic leaderstats setup.
game.Players.PlayerAdded:Connect(function(player)
    local leaderstats = Instance.new("Folder")
    leaderstats.Name = "leaderstats"
    leaderstats.Parent = player

    local score = Instance.new("IntValue")
    score.Name = "Score"
    score.Value = 0
    score.Parent = leaderstats
end)
"""
            "gui" in p || "button" in p ->
                """-- LocalScript: create a simple screen GUI.
local Players = game:GetService("Players")
local player = Players.LocalPlayer
local gui = Instance.new("ScreenGui")
gui.Name = "OnyxGeneratedGui"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local button = Instance.new("TextButton")
button.Size = UDim2.fromOffset(220, 54)
button.Position = UDim2.fromScale(0.5, 0.5)
button.AnchorPoint = Vector2.new(0.5, 0.5)
button.Text = "Click me"
button.Parent = gui

button.Activated:Connect(function()
    button.Text = "Clicked!"
end)
"""
            else ->
                """-- ONYX offline starter template
-- Request: ${raw.replace("\n", " ")}
-- The current offline template engine does not understand this request yet.
-- Try asking for: a GUI button, leaderstats, or a part created on touch.
-- This is a template-based starter, not a trained language model.
"""
        }
    }
}
