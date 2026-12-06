; ModuleID = '/home/kali/project/tools/pkb_lift/build/third_party/remill/lib/Arch/X86/Runtime/amd64_avx.bc'
source_filename = "llvm-link"
target datalayout = "e-m:w-i64:64-f80:128-n8:16:32:64-S128"
target triple = "x86_64-unknown-windows-msvc-coff"

@llvm.global_ctors = appending global [0 x { i32, ptr, ptr }] zeroinitializer
@.data.0x180003000 = internal global [44 x i8] c"\03\00\00\00\01\00\00\00\04\00\00\00\01\00\00\00\05\00\00\00\09\00\00\00\02\00\00\00\06\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00", align 16, !pkb.pe_section !0

@pkb_export_3 = alias i8, ptr @.data.0x180003000

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_180001020_native() #0 {
entry:
  %0 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 32), align 4, !noalias !11
  %1 = mul i32 %0, 100
  %2 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 36), align 4, !noalias !11
  %3 = add i32 %2, %1
  %4 = zext i32 %3 to i64
  ret i64 %4
}

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_180001040_native() #0 {
entry:
  %0 = call ptr @llvm.launder.invariant.group.p0(ptr @sub_180001050_native)
  %1 = ptrtoint ptr %0 to i64
  ret i64 %1
}

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_180001050_native(i64 %arg0) #0 {
entry:
  %0 = trunc i64 %arg0 to i32
  %1 = mul i32 %0, -1640531535
  %2 = load i32, ptr @.data.0x180003000, align 4, !noalias !14
  %3 = xor i32 %2, %1
  %4 = mul i32 %3, 16777619
  %5 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 4), align 4, !noalias !14
  %6 = xor i32 %5, %4
  %7 = mul i32 %6, 16777619
  %8 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 8), align 4, !noalias !14
  %9 = xor i32 %8, %7
  %10 = mul i32 %9, 16777619
  %11 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 12), align 4, !noalias !14
  %12 = xor i32 %11, %10
  %13 = mul i32 %12, 16777619
  %14 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 16), align 4, !noalias !14
  %15 = xor i32 %14, %13
  %16 = mul i32 %15, 16777619
  %17 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 20), align 4, !noalias !14
  %18 = xor i32 %17, %16
  %19 = mul i32 %18, 16777619
  %20 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 24), align 4, !noalias !14
  %21 = xor i32 %20, %19
  %22 = mul i32 %21, 16777619
  %23 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 28), align 4, !noalias !14
  %24 = xor i32 %23, %22
  %25 = mul i32 %24, 16777619
  %state.sroa.876.sroa.0.0.insert.ext.i = zext i32 %25 to i64
  ret i64 %state.sroa.876.sroa.0.0.insert.ext.i
}

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_1800010c0_native(i64 %arg0) #0 {
entry:
  %0 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 40), align 4, !noalias !17
  %slt.synth.i = icmp slt i32 %0, 2
  br i1 %slt.synth.i, label %1, label %3

1:                                                ; preds = %3, %entry
  %state.sroa.7526.sroa.0.0.i = phi i32 [ 0, %entry ], [ 8, %3 ]
  %2 = zext nneg i32 %state.sroa.7526.sroa.0.0.i to i64
  br i1 %slt.synth.i, label %27, label %sub_1800010c0_native.abi.exit

3:                                                ; preds = %entry
  %4 = load i64, ptr @.data.0x180003000, align 8, !noalias !17
  %5 = load i64, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 8), align 8, !noalias !17
  %6 = load i64, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 16), align 8, !noalias !17
  %7 = load i64, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 24), align 8, !noalias !17
  %8 = mul i64 %arg0, %4
  %9 = lshr i64 %4, 32
  %10 = mul i64 %arg0, %9
  %11 = mul i64 %arg0, %5
  %12 = lshr i64 %5, 32
  %13 = mul i64 %arg0, %12
  %14 = add i64 %11, 2
  %15 = mul i64 %arg0, %6
  %16 = lshr i64 %6, 32
  %17 = mul i64 %arg0, %16
  %18 = mul i64 %arg0, %7
  %19 = lshr i64 %7, 32
  %20 = mul i64 %arg0, %19
  %21 = add i64 %15, 4
  %22 = add i64 %18, 6
  %23 = shl i64 %10, 32
  %state.sroa.1.sroa.0.sroa.6.0.insert.shift89.i = add i64 %23, 4294967296
  %state.sroa.1.sroa.0.sroa.0.0.insert.ext85.i = and i64 %8, 4294967295
  %state.sroa.1.sroa.0.sroa.0.0.insert.insert87.i = or disjoint i64 %state.sroa.1.sroa.0.sroa.6.0.insert.shift89.i, %state.sroa.1.sroa.0.sroa.0.0.insert.ext85.i
  %24 = shl i64 %13, 32
  %state.sroa.1.sroa.8.sroa.6.0.insert.shift80.i = add i64 %24, 12884901888
  %state.sroa.1.sroa.8.sroa.0.0.insert.ext76.i = and i64 %14, 4294967295
  %state.sroa.1.sroa.8.sroa.0.0.insert.insert78.i = or disjoint i64 %state.sroa.1.sroa.8.sroa.6.0.insert.shift80.i, %state.sroa.1.sroa.8.sroa.0.0.insert.ext76.i
  store i64 %state.sroa.1.sroa.0.sroa.0.0.insert.insert87.i, ptr @.data.0x180003000, align 8, !noalias !17
  store i64 %state.sroa.1.sroa.8.sroa.0.0.insert.insert78.i, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 8), align 8, !noalias !17
  %25 = shl i64 %17, 32
  %state.sroa.148.sroa.5.0.insert.shift69.i = add i64 %25, 21474836480
  %state.sroa.148.sroa.0.0.insert.ext65.i = and i64 %21, 4294967295
  %state.sroa.148.sroa.0.0.insert.insert67.i = or disjoint i64 %state.sroa.148.sroa.5.0.insert.shift69.i, %state.sroa.148.sroa.0.0.insert.ext65.i
  %26 = shl i64 %20, 32
  %state.sroa.20.sroa.5.0.insert.shift60.i = add i64 %26, 30064771072
  %state.sroa.20.sroa.0.0.insert.ext56.i = and i64 %22, 4294967295
  %state.sroa.20.sroa.0.0.insert.insert58.i = or disjoint i64 %state.sroa.20.sroa.5.0.insert.shift60.i, %state.sroa.20.sroa.0.0.insert.ext56.i
  store i64 %state.sroa.148.sroa.0.0.insert.insert67.i, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 16), align 8, !noalias !17
  store i64 %state.sroa.20.sroa.0.0.insert.insert58.i, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 24), align 8, !noalias !17
  br label %1

27:                                               ; preds = %1
  %28 = shl nuw nsw i64 %2, 2
  %29 = add i64 %28, ptrtoint (ptr @.data.0x180003000 to i64)
  %.tr.i = trunc i64 %arg0 to i32
  br label %30

30:                                               ; preds = %30, %27
  %state.sroa.6322.0.i = phi i64 [ %29, %27 ], [ %35, %30 ]
  %state.sroa.7526.sroa.0.1.i = phi i32 [ %state.sroa.7526.sroa.0.0.i, %27 ], [ %34, %30 ]
  %31 = inttoptr i64 %state.sroa.6322.0.i to ptr
  %32 = load i32, ptr %31, align 4
  %.narrow.i = mul i32 %32, %.tr.i
  %33 = add i32 %state.sroa.7526.sroa.0.1.i, %.narrow.i
  %34 = add i32 %state.sroa.7526.sroa.0.1.i, 1
  store i32 %33, ptr %31, align 4
  %35 = add i64 %state.sroa.6322.0.i, 4
  %36 = sub i64 %35, ptrtoint (ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 32) to i64)
  %37 = xor i64 %36, %35
  %38 = xor i64 %35, ptrtoint (ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 32) to i64)
  %39 = lshr i64 %38, 63
  %40 = lshr i64 %37, 63
  %41 = add nuw nsw i64 %40, %39
  %42 = icmp eq i64 %41, 2
  %43 = icmp slt i64 %36, 0
  %44 = xor i1 %43, %42
  br i1 %44, label %30, label %sub_1800010c0_native.abi.exit

sub_1800010c0_native.abi.exit:                    ; preds = %1, %30
  %state.sroa.6322.1.i = phi i64 [ %2, %1 ], [ %35, %30 ]
  ret i64 %state.sroa.6322.1.i
}

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_180001150_native(i64 %arg0, i64 %arg1, i64 %arg2) #0 {
entry:
  %0 = shl i64 %arg0, 2
  %1 = and i64 %0, 28
  %2 = add i64 %1, ptrtoint (ptr @.data.0x180003000 to i64)
  %3 = inttoptr i64 %2 to ptr
  %4 = load i32, ptr %3, align 4, !noalias !20
  %5 = trunc i64 %arg0 to i32
  %6 = mul i32 %5, 3
  %7 = add i32 %4, %6
  %8 = trunc i64 %arg1 to i32
  %9 = mul i32 %8, 5
  %10 = add i32 %7, %9
  %11 = trunc i64 %arg2 to i32
  %12 = mul i32 %11, 7
  %13 = add i32 %10, %12
  %14 = zext i32 %13 to i64
  ret i64 %14
}

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_180001000_native(i64 %arg0, i64 %arg1) #0 {
entry:
  %0 = trunc i64 %arg1 to i32
  switch i32 %0, label %sub_180001000_native.abi.exit [
    i32 1, label %1
    i32 2, label %4
  ]

1:                                                ; preds = %entry
  %2 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 32), align 4, !noalias !23
  %3 = add i32 %2, 1
  store i32 %3, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 32), align 4, !noalias !23
  br label %sub_180001000_native.abi.exit

4:                                                ; preds = %entry
  %5 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 36), align 4, !noalias !23
  %6 = add i32 %5, 1
  store i32 %6, ptr getelementptr inbounds nuw (i8, ptr @.data.0x180003000, i64 36), align 4, !noalias !23
  br label %sub_180001000_native.abi.exit

sub_180001000_native.abi.exit:                    ; preds = %entry, %1, %4
  ret i64 1
}

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(inaccessiblemem: readwrite)
declare ptr @llvm.launder.invariant.group.p0(ptr) #1

attributes #0 = { noinline nounwind "pkb.output_root" "pkb.public_entry" }
attributes #1 = { nocallback nofree nosync nounwind speculatable willreturn memory(inaccessiblemem: readwrite) }

!llvm.ident = !{!1, !1, !1, !1}
!llvm.module.flags = !{!2, !3, !4, !5, !6, !7, !8}
!llvm.dbg.cu = !{!9}

!0 = !{!".data", i64 6442463232}
!1 = !{!"Ubuntu clang version 21.1.8 (++20251221032842+2078da43e25a-1~exp1~20251221153008.77)"}
!2 = !{i32 1, !"wchar_size", i32 4}
!3 = !{i32 7, !"frame-pointer", i32 2}
!4 = !{i32 7, !"Dwarf Version", i32 5}
!5 = !{i32 2, !"Debug Info Version", i32 3}
!6 = !{i32 4, !"pkb.preserve_callgraph", i32 1}
!7 = !{i32 4, !"pkb.target_arch", i32 0}
!8 = !{i32 4, !"pkb.target_os", !"windows"}
!9 = distinct !DICompileUnit(language: DW_LANG_C_plus_plus_14, file: !10, producer: "Ubuntu clang version 21.1.8 (++20251221032842+2078da43e25a-1~exp1~20251221153008.77)", isOptimized: false, runtimeVersion: 0, emissionKind: FullDebug, splitDebugInlining: false, nameTableKind: None)
!10 = !DIFile(filename: "/home/kali/project/tools/pkb_lift/third_party/remill/lib/Arch/X86/Runtime/BasicBlock.cpp", directory: "/home/kali/project/tools/pkb_lift/build/third_party/remill/lib/Arch/X86/Runtime", checksumkind: CSK_MD5, checksum: "ba626b588e279e6a04a7b2465b67942c")
!11 = !{!12}
!12 = distinct !{!12, !13, !"sub_180001020: %state"}
!13 = distinct !{!13, !"sub_180001020"}
!14 = !{!15}
!15 = distinct !{!15, !16, !"sub_180001050: %state"}
!16 = distinct !{!16, !"sub_180001050"}
!17 = !{!18}
!18 = distinct !{!18, !19, !"sub_1800010c0: %state"}
!19 = distinct !{!19, !"sub_1800010c0"}
!20 = !{!21}
!21 = distinct !{!21, !22, !"sub_180001150: %state"}
!22 = distinct !{!22, !"sub_180001150"}
!23 = !{!24}
!24 = distinct !{!24, !25, !"sub_180001000: %state"}
!25 = distinct !{!25, !"sub_180001000"}
