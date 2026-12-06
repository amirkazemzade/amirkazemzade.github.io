/**
 * Amirhossein Kazemzadeh — Career & Portfolio Data
 */
window.CAREER_DATA = {
  profile: {
    name: "Amirhossein",
    fullName: "Amirhossein Kazemzadeh",
    roleBadge: "Software Engineer · Kotlin, Jetpack Compose & KMP · Edge ML",
    availability: "Software Engineer · Android, KMP & Client Systems",
    email: "amirkzm0098@gmail.com",
    location: "Mashhad, Iran",
    github: "https://github.com/amirkazemzade",
    linkedin: "https://www.linkedin.com/in/amir-kazemzade-5aa6b42b2",
    languages: "Persian (Native) · English (B2–C1)",
    education: "B.Sc. Software Engineering · Shahrood Univ. of Tech (GPA 17.17/20)",
  },

  metrics: [
    { value: "24/7", label: "Continuous Client Uptime" },
    { value: "R8", label: "Optimized Release Footprint" },
    { value: "4-Layer", label: "Clean Architecture (KMP & CMP)" },
    { value: "17.17", label: "B.Sc. Software Eng. GPA (/20)" },
  ],

  techStack: [
    "Kotlin (Expert)",
    "Jetpack Compose",
    "Kotlin Multiplatform (KMP)",
    "Compose Multiplatform (CMP)",
    "4-Layer Clean Architecture",
    "Coroutines & StateFlow",
    "Ktor & OkHttp",
    "Room & Protobuf",
    "R8 / ProGuard Optimization",
    "JNI / JNA Native Interop",
    "LiteRT & ONNX Runtime",
    "Crash Observability",
    "Compose Screenshot Testing",
    "GitHub Actions & Docker",
  ],

  timeline: [
    {
      period: "Sep 2025 — Present",
      era: "Native Android, KMP/CMP & Edge AI",
      title: "Software Engineer · Client & Embedded Systems",
      summary:
        "Architecting resilient offline-first client software across Android displays, mobile/tablet form factors, Linux Desktop JVM, and embedded Edge AI nodes using 4-layer Clean Architecture.",
      highlights: [
        "Refactored a legacy monolithic Android media client into a modular 4-layer Clean Architecture with atomic A/B asset updates for continuous 24/7 reliability",
        "Applied heap profiling, leak elimination, and R8/ProGuard build optimization alongside structured crash observability",
        "Built a cross-platform desktop JVM client in KMP & Compose Multiplatform with custom lifecycle-safe JNA native bindings",
        "Implemented an on-device Edge AI computer vision pipeline integrating external UVC/HAL camera streams with LiteRT, ONNX Runtime, and OpenCV",
      ],
    },
    {
      period: "Jul 2024 — Sep 2025",
      era: "National Service",
      title: "Mandatory National Service",
      summary:
        "Completed compulsory national service before returning immediately to full-time Android and systems engineering.",
      highlights: [
        "Fulfilled compulsory national service obligations",
      ],
    },
    {
      period: "Oct 2023 — Jul 2024",
      era: "Native Android Specialization",
      title: "Software Engineer · Upskilling & Independent Projects",
      summary:
        "Dedicated focus on deep native Android internals, Kotlin Multiplatform, and modern declarative UI engineering.",
      highlights: [
        "Mastered Jetpack Compose, Kotlin Coroutines & StateFlow, Dagger/Hilt, and modular Clean Architecture",
        "Focused on heap dump profiling, memory leak elimination, and Compose Screenshot Testing automation",
      ],
    },
    {
      period: "Dec 2021 — Oct 2023",
      era: "Cross-Platform Mobile & Web Foundations",
      title: "Mobile & Web Developer · Cross-Platform Client Systems",
      summary:
        "Built multi-role mobile client modules, administrative RBAC utilities, and responsive web dashboards with automated CI/CD release workflows.",
      highlights: [
        "Engineered an Android RBAC administrative client with granular role permissions and operational telemetry",
        "Developed an internal reporting web portal backed by RESTful APIs and typed client state",
        "Set up automated CI/CD build and release pipelines for Android client deliverables",
      ],
    },
    {
      period: "Sep 2019 — Sep 2023",
      era: "Academic Foundation & Mentoring",
      title: "B.Sc. in Software Engineering · Shahrood University of Technology",
      summary:
        "Graduated with a 17.17 / 20.0 GPA while teaching Kotlin and cross-platform mobile workshops to younger cohorts.",
      highlights: [
        "Designed and delivered introductory Kotlin and mobile engineering workshops for undergraduate students",
        "Served as Teaching Assistant (TA) for undergraduate computer engineering courses",
      ],
    },
  ],

  projects: [
    {
      id: "signage-kmp",
      tag: "Embedded Displays & Desktop · KMP / CMP",
      title: "24/7 Media Display & KMP Desktop Client",
      subtitle: "Offline-first 4-layer Clean Architecture across embedded displays & Linux JVM",
      impact: "24/7 continuous uptime · R8 optimized build · Custom JNA Interop",
      summary:
        "Re-architected a monolithic Android media display client into a modular 4-layer Clean Architecture with atomic A/B asset updates—sustaining continuous media playback on constrained hardware alongside a shared KMP/CMP desktop JVM client.",
      stack: ["Kotlin Multiplatform", "Compose Multiplatform", "4-Layer Clean Arch", "R8 / ProGuard", "JNA Interop", "Telemetry"],
      architecture: [
        "Shared Domain, Data, and Presentation modules in KMP/CMP with isolated Gradle boundaries",
        "Custom lifecycle-safe JNA native bindings for deterministic off-heap C memory cleanup",
        "Offline-first media scheduler with atomic A/B asset staging and automated crash telemetry",
      ],
      metrics: [
        { label: "Footprint", value: "Low-RAM" },
        { label: "Build Mode", value: "R8 Shrunk" },
        { label: "Uptime Target", value: "24/7" },
      ],
      codeSnippet: `// Custom lifecycle-safe native handle cleanup via JNA
class NativeMediaBridge(private val nativeLib: NativeMediaLibrary) : AutoCloseable {
    private var handlePtr: Pointer? = nativeLib.media_player_new(instancePtr)

    fun stopAndRelease() {
        handlePtr?.let { ptr ->
            nativeLib.media_player_stop(ptr)
            nativeLib.media_player_release(ptr)
        }
        handlePtr = null
    }

    override fun close() = stopAndRelease()
}`,
    },
    {
      id: "edge-ai-vision",
      tag: "Edge AI & IoT · HAL / UVC",
      title: "Edge AI Vision & UVC Camera Node",
      subtitle: "On-device MobileNet inference over external UVC/HAL camera streams",
      impact: "Real-time object tracking · USB UVC & HAL integration",
      summary:
        "Built an on-device Edge AI computer vision pipeline integrating external USB camera streams via UVC protocol and HAL-level bindings with quantized vision models.",
      stack: ["LiteRT", "ONNX Runtime", "OpenCV", "MobileNet", "UVC / HAL", "Embedded Linux"],
      architecture: [
        "Fine-tuned compact MobileNet models for low-latency on-device detection and tracking",
        "Low-latency USB camera frame pipeline bridging UVC/HAL communication into native Kotlin buffers",
        "Conflated coroutine frame processing pipeline avoiding backpressure spikes on constrained ARM hardware",
      ],
      metrics: [
        { label: "Runtimes", value: "LiteRT + ONNX" },
        { label: "Target", value: "Edge ARM" },
        { label: "Camera", value: "USB UVC/HAL" },
      ],
      codeSnippet: `fun processCameraFrames(frames: Flow<ByteBuffer>): Flow<DetectionResult> =
    frames
        .conflate() // Drop stale frames to keep edge latency bounded
        .map { buffer ->
            val preprocessed = openCvPreprocessor.resizeToTensor(buffer, 224, 224)
            liteRtInterpreter.runInference(preprocessed)
        }
        .flowOn(Dispatchers.Default)`,
    },
    {
      id: "asset-management",
      tag: "Adaptive Android · Jetpack Compose",
      title: "Asset Management",
      subtitle: "Multi-form-factor mobile, foldable & tablet client for offline cataloging",
      impact: "Adaptive multi-pane Compose UI · Offline attachment queue",
      summary:
        "Built an adaptive Android client for structured asset management—supporting field lookup, high-resolution condition attachments, and periodic inspection workflows with offline Room persistence.",
      stack: ["Jetpack Compose", "Android SDK", "Room", "Adaptive Layout", "Coroutines", "Screenshot Tests"],
      architecture: [
        "Adaptive phone, foldable, and tablet Compose layouts scaling cleanly from compact screens to 2-pane views",
        "Offline-capable Room catalog and attachment queue synchronizing inspection media when connectivity returns",
        "Automated UI regression coverage validated with Compose Screenshot Testing",
      ],
      metrics: [
        { label: "Form Factors", value: "Phone + Fold + Tablet" },
        { label: "Workflow", value: "Offline Sync" },
        { label: "Persistence", value: "Room DB" },
      ],
      codeSnippet: `@Composable
fun AssetDetailPane(
    asset: ManagedAsset,
    onSubmitCheck: (InspectionState) -> Unit,
    modifier: Modifier = Modifier
) {
    ElevatedCard(modifier = modifier.fillMaxWidth()) {
        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(asset.catalogCode, style = MaterialTheme.typography.labelLarge)
            Text(asset.title, style = MaterialTheme.typography.titleLarge)
            InspectionChecklist(asset.lastStatus, onSubmitCheck)
        }
    }
}`,
    },
    {
      id: "agri-logistics",
      tag: "Operations Suite · Mobile & Web",
      title: "Logistics & RBAC Admin Suite",
      subtitle: "Multi-role dispatch mobile platform, RBAC admin client & web dashboard",
      impact: "Role-based workflows · Automated Android CI/CD",
      summary:
        "Developed multi-role client modules for an operational logistics platform—paired with a dedicated Android RBAC administration utility and a responsive web reporting dashboard.",
      stack: ["Android", "Flutter & Dart", "Flutter Web", "REST APIs", "RBAC Security", "CI/CD Pipelines"],
      architecture: [
        "Role-based dispatch workflows across field operators, couriers, and central hub coordinators",
        "Standalone Android administrative utility managing RBAC permissions and operational telemetry",
        "Automated CI/CD Android build and release pipelines for predictable delivery",
      ],
      metrics: [
        { label: "Clients", value: "Android + Web" },
        { label: "Security", value: "RBAC Admin" },
        { label: "Delivery", value: "CI/CD Auto" },
      ],
      codeSnippet: `sealed interface DispatchRole {
    data class FieldOperator(val hubId: String) : DispatchRole
    data class Courier(val unitCode: String) : DispatchRole
    data class HubCoordinator(val dockId: Int) : DispatchRole
    data class Admin(val permissions: Set<RbacPermission>) : DispatchRole
}`,
    },
  ],

  codeTabs: {
    compose: {
      filename: "OfflineAssetSyncUseCase.kt",
      language: "Kotlin · 4-Layer Clean Architecture (KMP)",
      code: `class SyncScheduleUseCase(
    private val remoteApi: ScheduleRemoteDataSource,
    private val localStore: AssetStagingStore,
    private val telemetry: CrashTelemetry
) {
    suspend operator fun invoke(deviceId: String): Result<ScheduleVersion> = runCatching {
        val manifest = remoteApi.fetchManifest(deviceId)
        // Stage media into inactive slot B before atomic pointer swap
        localStore.stageAssetsToInactiveSlot(manifest.assets)
        localStore.verifyChecksums(manifest.checksums)
        localStore.commitAtomicSlotSwap(manifest.version)
        manifest.version
    }.onFailure { error ->
        telemetry.captureException(error, tag = "ab_asset_sync")
    }
}`,
    },
    viewmodel: {
      filename: "NativeInteropBridge.kt",
      language: "Kotlin · Custom JNA Native Interop",
      code: `interface NativePlayerApi : Library {
    fun player_context_new(argc: Int, argv: Array<String>): Pointer?
    fun player_session_new(ctx: Pointer): Pointer?
    fun player_session_play(session: Pointer): Int
    fun player_session_stop(session: Pointer)
    fun player_session_release(session: Pointer)
    fun player_context_release(ctx: Pointer)
}

// Explicit off-heap C memory lifecycle prevents long-running native leaks
fun withNativePlayer(api: NativePlayerApi, block: (Pointer) -> Unit) {
    val ctx = requireNotNull(api.player_context_new(0, emptyArray()))
    val session = requireNotNull(api.player_session_new(ctx))
    try { block(session) } finally {
        api.player_session_stop(session)
        api.player_session_release(session)
        api.player_context_release(ctx)
    }
}`,
    },
    baseline: {
      filename: "EdgeVisionPipeline.kt",
      language: "Kotlin · LiteRT / ONNX Edge Inference",
      code: `class EdgeVisionAnalyzer(
    private val detector: LiteRtDetector,
    private val tracker: MotionTracker
) {
    fun analyzeUvcStream(frames: Flow<UvcFrame>): Flow<List<TrackedTarget>> =
        frames
            .conflate()
            .map { frame ->
                val detections = detector.detectObjects(frame.nv21Bytes)
                tracker.updateTracks(detections, frame.timestampMs)
            }
            .flowOn(Dispatchers.Default)
}`,
    },
    gradle: {
      filename: "ScreenshotRegressionTest.kt",
      language: "Kotlin · Compose Screenshot Testing API",
      code: `@Preview(name = "ClientStatusCard_1080p", showBackground = true)
@Composable
fun ClientStatusCardPreview() {
    ClientTheme {
        ClientStatusCard(
            heapUsedMb = 240,
            heapBudgetMb = 512,
            syncState = SyncState.SlotBReady,
            r8Optimized = true
        )
    }
}`,
    },
  },
};
