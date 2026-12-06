; ModuleID = '/home/kali/project/tools/pkb_lift/build/third_party/remill/lib/Arch/X86/Runtime/amd64_avx.bc'
source_filename = "llvm-link"
target datalayout = "e-m:w-i64:64-f80:128-n8:16:32:64-S128"
target triple = "x86_64-unknown-windows-msvc-coff"

@__pkb_seh_context = internal thread_local global [187 x i64] zeroinitializer, align 16
@__pkb_seh_desc = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017cb_native to i64), i64 0, i64 0]
@__pkb_seh_desc.45 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017cb_native to i64), i64 0, i64 0]
@__pkb_seh_desc.46 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017cb_native to i64), i64 0, i64 0]
@__pkb_seh_desc.47 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017cb_native to i64), i64 0, i64 0]
@__pkb_seh_desc.48 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017cb_native to i64), i64 0, i64 0]
@__pkb_seh_desc.49 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017cb_native to i64), i64 0, i64 0]
@__pkb_seh_desc.50 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017cb_native to i64), i64 0, i64 0]
@__pkb_seh_desc.52 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017cb_native to i64), i64 0, i64 0]
@__pkb_seh_desc.53 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017cb_native to i64), i64 0, i64 0]
@__pkb_seh_desc.54 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017cb_native to i64), i64 0, i64 0]
@__pkb_seh_desc.55 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017f0_native to i64), i64 0, i64 0]
@__pkb_seh_desc.56 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017f0_native to i64), i64 0, i64 0]
@__pkb_seh_desc.57 = internal constant [4 x i64] [i64 1, i64 ptrtoint (ptr @sub_1400017f0_native to i64), i64 0, i64 0]
@llvm.global_ctors = appending global [1 x { i32, ptr, ptr }] [{ i32, ptr, ptr } { i32 65535, ptr @__pkb_seh_bridge_init, ptr null }]
@__pkb_seh_bridge_anchor = internal global i8 0
@.str.0x1400021b8 = private unnamed_addr constant [12 x i8] c"checked %d\0A\00"
@.str.0x1400021a8 = private unnamed_addr constant [12 x i8] c"tail import\00"
@.str.0x140002170 = private unnamed_addr constant [8 x i8] c"die %d\0A\00"
@.str.0x140002198 = private unnamed_addr constant [15 x i8] c"unreachable 1\0A\00"
@.str.0x140002188 = private unnamed_addr constant [15 x i8] c"unreachable 2\0A\00"
@.str.0x140002160 = private unnamed_addr constant [12 x i8] c"atexit ran\0A\00"
@.str.0x140002178 = private unnamed_addr constant [11 x i8] c"signal %d\0A\00"
@__pkb_crt_started = internal global i8 0
@.image.0x140002000 = internal global <{ [1024 x i8], [7168 x i8], <{ [304 x i8], i64, [16 x i8], i64, i64, [1202 x i8] }>, [2550 x i8], [136 x i8], [3960 x i8] }> <{ [1024 x i8] c"MZ\90\00\03\00\00\00\04\00\00\00\FF\FF\00\00\B8\00\00\00\00\00\00\00@\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\E0\00\00\00\0E\1F\BA\0E\00\B4\09\CD!\B8\01L\CD!This program cannot be run in DOS mode.\0D\0D\0A$\00\00\00\00\00\00\00yI\D5`=(\BB3=(\BB3=(\BB34P(3?(\BB3R^'3>(\BB3=(\BA3\1E(\BB3R^\1133(\BB3R^\103>(\BB3R^&3<(\BB3Rich=(\BB3\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00PE\00\00d\86\05\00@\DF\06k\00\00\00\00\00\00\00\00\F0\00\22\00\0B\02\0A\00\00\0A\00\00\00\0E\00\00\00\00\00\00\10\15\00\00\00\10\00\00\00\00\00@\01\00\00\00\00\10\00\00\00\02\00\00\05\00\02\00\00\00\00\00\05\00\02\00\00\00\00\00\00`\00\00\00\04\00\00\00\00\00\00\03\00@\81\00\00\10\00\00\00\00\00\00\10\00\00\00\00\00\00\00\00\10\00\00\00\00\00\00\10\00\00\00\00\00\00\00\00\00\00\10\00\00\00\00\00\00\00\00\00\00\00\84\22\00\00<\00\00\00\00\00\00\00\00\00\00\00\00@\00\00\14\01\00\00\00\00\00\00\00\00\00\00\00P\00\00\10\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00 \00\00(\01\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00.text\00\00\00\12\08\00\00\00\10\00\00\00\0A\00\00\00\04\00\00\00\00\00\00\00\00\00\00\00\00\00\00 \00\00`.rdata\00\00\0A\06\00\00\00 \00\00\00\08\00\00\00\0E\00\00\00\00\00\00\00\00\00\00\00\00\00\00@\00\00@.data\00\00\00\88\00\00\00\000\00\00\00\02\00\00\00\16\00\00\00\00\00\00\00\00\00\00\00\00\00\00@\00\00\C0.pdata\00\00\14\01\00\00\00@\00\00\00\02\00\00\00\18\00\00\00\00\00\00\00\00\00\00\00\00\00\00@\00\00@.reloc\00\00$\00\00\00\00P\00\00\00\02\00\00\00\1A\00\00\00\00\00\00\00\00\00\00\00\00\00\00@\00\00B\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00", [7168 x i8] zeroinitializer, <{ [304 x i8], i64, [16 x i8], i64, i64, [1202 x i8] }> <{ [304 x i8] c"\CC%\00\00\00\00\00\00\B6%\00\00\00\00\00\00\A6%\00\00\00\00\00\00\8C%\00\00\00\00\00\00n%\00\00\00\00\00\00f%\00\00\00\00\00\00V%\00\00\00\00\00\00F%\00\00\00\00\00\00\E2%\00\00\00\00\00\00\00\00\00\00\00\00\00\00d$\00\00\00\00\00\00r$\00\00\00\00\00\00z$\00\00\00\00\00\00\84$\00\00\00\00\00\00\92$\00\00\00\00\00\00\A2$\00\00\00\00\00\00\B0$\00\00\00\00\00\00\BA$\00\00\00\00\00\00Z$\00\00\00\00\00\00\D2$\00\00\00\00\00\00\E0$\00\00\00\00\00\00\F6$\00\00\00\00\00\00\0A%\00\00\00\00\00\00\16%\00\00\00\00\00\00 %\00\00\00\00\00\002%\00\00\00\00\00\00B$\00\00\00\00\00\00*$\00\00\00\00\00\00\22$\00\00\00\00\00\00\1A$\00\00\00\00\00\00\12$\00\00\00\00\00\00\0A$\00\00\00\00\00\00\00$\00\00\00\00\00\00\F2#\00\00\00\00\00\00\C6$\00\00\00\00\00\00\E8#\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00", i64 ptrtoint (ptr @sub_140001258_native to i64), [16 x i8] zeroinitializer, i64 ptrtoint (ptr @sub_140001440_native to i64), i64 ptrtoint (ptr @sub_140001580_native to i64), [1202 x i8] c"\00\00\00\00\00\00\00\00atexit ran\0A\00\00\00\00\00die %d\0A\00signal %d\0A\00\00\00\00\00\00unreachable 2\0A\00\00unreachable 1\0A\00\00tail import\00\00\00\00\00checked %d\0A\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\01\04\01\00\04B\00\00\01\06\02\00\062\020\11\06\02\00\062\020\22\15\00\00\01\00\00\00\C7\11\00\00-\12\00\00\B0\17\00\00\00\00\00\00\01\04\01\00\04b\00\00\01\06\02\00\062\02P\09\0A\04\00\0A4\06\00\0A2\06p\22\15\00\00\01\00\00\00\CA\12\00\00\08\14\00\00\CB\17\00\00\08\14\00\00\01\0A\04\00\0A4\06\00\0A2\06p\09\04\01\00\04B\00\00\22\15\00\00\01\00\00\00\A7\16\00\00\DA\16\00\00\F0\17\00\00\DA\16\00\00\01\0A\04\00\0A4\08\00\0A2\06p\10#\00\00\00\00\00\00\00\00\00\004$\00\00P \00\00\C0\22\00\00\00\00\00\00\00\00\00\00\FC%\00\00\00 \00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\CC%\00\00\00\00\00\00\B6%\00\00\00\00\00\00\A6%\00\00\00\00\00\00\8C%\00\00\00\00\00\00n%\00\00\00\00\00\00f%\00\00\00\00\00\00V%\00\00\00\00\00\00F%\00\00\00\00\00\00\E2%\00\00\00\00\00\00\00\00\00\00\00\00\00\00d$\00\00\00\00\00\00r$\00\00\00\00\00\00z$\00\00\00\00\00\00\84$\00\00\00\00\00\00\92$\00\00\00\00\00\00\A2$\00\00\00\00\00\00\B0$\00\00\00\00\00\00\BA$\00\00\00\00\00\00Z$\00\00\00\00\00\00\D2$\00\00\00\00\00\00\E0$\00\00\00\00\00\00\F6$\00\00\00\00\00\00\0A%\00\00\00\00\00\00\16%\00\00\00\00\00\00 %\00\00\00\00\00\002%\00\00\00\00\00\00B$\00\00\00\00\00\00*$\00\00\00\00\00\00\22$\00\00\00\00\00\00\1A$\00\00\00\00\00\00\12$\00\00\00\00\00\00\0A$\00\00\00\00\00\00\00$\00\00\00\00\00\00\F2#\00\00\00\00\00\00\C6$\00\00\00\00\00\00\E8#\00\00\00\00\00\00\00\00\00\00\00\00\00\00O\05fflush\00\00T\01__iob_func\00\00\B3\05printf\00\00H\05exit\00\00\B7\05puts\00\00\00\02_exit\00*\05abort\00\C9\05signal\00\00MSVCR100.dll\00\00\1E\01__C_specific_handler\00\00[\04_unlock\00H\01__dllonexit\00\F6\02_lock\00\9D\03_onexit\00\9E\01_amsg_exit\00\00R\01__getmainargs\00\1A\01_XcptFilter\00\B5\01_cexit\00\00S\01__initenv\00\86\02_initterm\00\87\02_initterm_e\00\C5\01_configthreadlocale\00|\01__setusermatherr\00\00\C4\01_commode\00\00\1C\02_fmode\00\00y\01__set_app_type\00\00\00\01?terminate@@YAXXZ\00\EE\00EncodePointer\00\CB\00DecodePointer\00\C0\04Sleep\00\B3\04SetUnhandledExceptionFilter\00\A9\03QueryPerformanceCounter\00\9A\02GetTickCount\00\00\CB\01GetCurrentThreadId\00\00\C7\01GetCurrentProcessId\00\80\02GetSystemTimeAsFileTime\00KERNEL32.dll\00\00" }>, [2550 x i8] zeroinitializer, [136 x i8] c"\01\00\00\00\FF\FF\FF\FF\FF\FF\FF\FF\FE\FF\FF\FF\01\00\00\00\00\00\00\002\A2\DF-\99+\00\00\CD] \D2f\D4\FF\FF\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00", [3960 x i8] zeroinitializer }>, section ".pkbimage", align 4096

; Function Attrs: nocallback nofree nosync nounwind willreturn memory(argmem: readwrite)
declare !remill.function.type !13 void @llvm.lifetime.start.p0(i64 immarg, ptr captures(none)) #0

; Function Attrs: nocallback nofree nosync nounwind willreturn memory(argmem: readwrite)
declare !remill.function.type !13 void @llvm.lifetime.end.p0(i64 immarg, ptr captures(none)) #0

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(none)
declare !remill.function.type !13 i32 @llvm.umin.i32(i32, i32) #1

; Function Attrs: nocallback nofree nounwind willreturn memory(argmem: write)
declare !remill.function.type !13 void @llvm.memset.p0.i64(ptr writeonly captures(none), i8, i64, i1 immarg) #2

; Function Attrs: nocallback nofree nounwind willreturn memory(argmem: readwrite)
declare !remill.function.type !13 void @llvm.memcpy.p0.p0.i64(ptr noalias writeonly captures(none), ptr noalias readonly captures(none), i64, i1 immarg) #3

; Function Attrs: alwaysinline nosync nounwind willreturn memory(read) uwtable
define internal i64 @__pkb_teb_base() #4 {
entry:
  %teb = load i64, ptr addrspace(256) inttoptr (i64 48 to ptr addrspace(256)), align 8
  ret i64 %teb
}

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(none)
declare nonnull ptr @llvm.threadlocal.address.p0(ptr nonnull) #1

; Function Attrs: noinline uwtable
define internal void @__pkb_seh_raise(i32 %0, i32 %1, i64 %2, i32 %3, i64 %4) #5 {
entry:
  %5 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %6 = getelementptr inbounds nuw i8, ptr %5, i64 8
  store i32 %0, ptr %6, align 4
  %7 = getelementptr inbounds nuw i8, ptr %5, i64 12
  store i32 %1, ptr %7, align 4
  %8 = getelementptr inbounds nuw i8, ptr %5, i64 24
  store i64 %2, ptr %8, align 8
  %9 = call i32 @llvm.umin.i32(i32 %3, i32 15)
  %10 = getelementptr inbounds nuw i8, ptr %5, i64 32
  store i32 %9, ptr %10, align 4
  %11 = icmp eq i64 %4, 0
  br i1 %11, label %done, label %copy.check

copy.check:                                       ; preds = %copy.body, %entry
  %12 = phi i32 [ 0, %entry ], [ %21, %copy.body ]
  %13 = icmp ult i32 %12, %9
  br i1 %13, label %copy.body, label %done

copy.body:                                        ; preds = %copy.check
  %14 = zext i32 %12 to i64
  %15 = shl nuw nsw i64 %14, 3
  %16 = add i64 %4, %15
  %17 = inttoptr i64 %16 to ptr
  %18 = getelementptr inbounds nuw i8, ptr %5, i64 40
  %19 = getelementptr inbounds nuw i64, ptr %18, i64 %14
  %20 = load i64, ptr %17, align 8
  store i64 %20, ptr %19, align 8
  %21 = add nuw i32 %12, 1
  br label %copy.check

done:                                             ; preds = %copy.check, %entry
  %22 = getelementptr inbounds nuw i8, ptr %5, i64 160
  %23 = getelementptr inbounds nuw i8, ptr %5, i64 176
  store ptr %6, ptr %22, align 8
  %24 = getelementptr inbounds nuw i8, ptr %5, i64 168
  store ptr %23, ptr %24, align 8
  %25 = getelementptr inbounds nuw i8, ptr %5, i64 424
  store i64 %2, ptr %25, align 8
  ret void
}

; Function Attrs: noinline uwtable
define internal range(i32 -1, 2) i32 @__pkb_seh_search() #5 {
entry:
  %0 = alloca [19 x i64], align 8
  %active.filter = alloca [3 x i64], align 8
  %1 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %2 = getelementptr inbounds nuw i8, ptr %1, i64 8
  %3 = getelementptr inbounds nuw i8, ptr %1, i64 160
  %4 = ptrtoint ptr %3 to i64
  %5 = getelementptr inbounds nuw i8, ptr %1, i64 1408
  %6 = load i64, ptr %5, align 8
  %7 = getelementptr inbounds nuw i8, ptr %1, i64 1456
  %8 = getelementptr inbounds nuw i8, ptr %1, i64 12
  %9 = getelementptr inbounds nuw i8, ptr %active.filter, i64 8
  %10 = getelementptr inbounds nuw i8, ptr %active.filter, i64 16
  %11 = ptrtoint ptr %active.filter to i64
  br label %node.check

node.check:                                       ; preds = %node.next, %entry
  %node = phi i64 [ %6, %entry ], [ %35, %node.next ]
  %nest.open = phi i64 [ 0, %entry ], [ %33, %node.next ]
  %12 = icmp eq i64 %node, 0
  br i1 %12, label %common.ret, label %node.body

node.body:                                        ; preds = %node.check
  %13 = inttoptr i64 %node to ptr
  %14 = getelementptr inbounds nuw i8, ptr %13, i64 8
  %15 = load ptr, ptr %14, align 8
  %16 = getelementptr inbounds nuw i8, ptr %13, i64 16
  %17 = load i64, ptr %16, align 8
  %18 = load i64, ptr %15, align 8
  br label %nest.check

nest.check:                                       ; preds = %nest.body, %node.body
  %nest.rec.in = phi ptr [ %7, %node.body ], [ %20, %nest.body ]
  %nest.opens = phi i64 [ 0, %node.body ], [ %27, %nest.body ]
  %nest.closes = phi i64 [ 0, %node.body ], [ %30, %nest.body ]
  %nest.rec = load i64, ptr %nest.rec.in, align 8
  %19 = icmp eq i64 %nest.rec, 0
  br i1 %19, label %nest.done, label %nest.body

nest.body:                                        ; preds = %nest.check
  %20 = inttoptr i64 %nest.rec to ptr
  %21 = getelementptr inbounds nuw i8, ptr %20, i64 8
  %22 = load i64, ptr %21, align 8
  %23 = getelementptr inbounds nuw i8, ptr %20, i64 16
  %24 = load i64, ptr %23, align 8
  %25 = icmp eq i64 %22, %node
  %26 = zext i1 %25 to i64
  %27 = add i64 %nest.opens, %26
  %28 = icmp eq i64 %24, %node
  %29 = zext i1 %28 to i64
  %30 = add i64 %nest.closes, %29
  br label %nest.check

nest.done:                                        ; preds = %nest.check
  %31 = add i64 %nest.open, %nest.opens
  %.not = icmp eq i64 %31, 0
  %32 = select i1 %.not, i32 0, i32 16
  %33 = sub i64 %31, %nest.closes
  br label %scope.check

common.ret:                                       ; preds = %verdict, %filter.call, %node.check, %found
  %common.ret.op = phi i32 [ 1, %found ], [ 0, %node.check ], [ 1, %filter.call ], [ -1, %verdict ]
  ret i32 %common.ret.op

scope.check:                                      ; preds = %scope.next, %nest.done
  %index = phi i64 [ 0, %nest.done ], [ %52, %scope.next ]
  %34 = icmp eq i64 %index, %18
  br i1 %34, label %node.next, label %scope.body

node.next:                                        ; preds = %scope.check
  %35 = load i64, ptr %13, align 8
  br label %node.check

scope.body:                                       ; preds = %scope.check
  %.idx = mul i64 %index, 24
  %36 = getelementptr i8, ptr %15, i64 %.idx
  %37 = getelementptr i8, ptr %36, i64 8
  %38 = load i64, ptr %37, align 8
  %39 = getelementptr i8, ptr %36, i64 16
  %40 = load i64, ptr %39, align 8
  switch i64 %38, label %filter.call [
    i64 1, label %found
    i64 0, label %scope.next
  ]

filter.call:                                      ; preds = %scope.body
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 8 dereferenceable(152) %0, ptr noundef nonnull align 8 dereferenceable(152) %2, i64 152, i1 false)
  %41 = load i32, ptr %8, align 4
  %42 = and i32 %41, -17
  %43 = or disjoint i32 %42, %32
  store i32 %43, ptr %8, align 4
  %44 = load i64, ptr %7, align 8
  store i64 %44, ptr %active.filter, align 8
  store i64 %6, ptr %9, align 8
  store i64 %node, ptr %10, align 8
  store i64 %11, ptr %7, align 8
  %45 = inttoptr i64 %38 to ptr
  %46 = ptrtoint ptr %37 to i64
  %47 = call win64cc i64 %45(i64 %4, i64 %17, i64 %46)
  store i64 %44, ptr %7, align 8
  %48 = trunc i64 %47 to i32
  %49 = load i64, ptr %1, align 8
  %.not1 = icmp eq i64 %49, 0
  br i1 %.not1, label %filter.after, label %common.ret

filter.after:                                     ; preds = %filter.call
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 8 dereferenceable(152) %2, ptr noundef nonnull align 8 dereferenceable(152) %0, i64 152, i1 false)
  %50 = icmp sgt i32 %48, 0
  br i1 %50, label %found, label %verdict

verdict:                                          ; preds = %filter.after
  %51 = icmp slt i32 %48, 0
  br i1 %51, label %common.ret, label %scope.next

scope.next:                                       ; preds = %scope.body, %verdict
  %52 = add i64 %index, 1
  br label %scope.check

found:                                            ; preds = %scope.body, %filter.after
  %53 = getelementptr inbounds nuw i8, ptr %1, i64 1416
  store i64 %node, ptr %53, align 8
  %54 = getelementptr inbounds nuw i8, ptr %1, i64 1424
  store i64 %40, ptr %54, align 8
  %55 = load i32, ptr %2, align 4
  %56 = zext i32 %55 to i64
  %57 = getelementptr inbounds nuw i8, ptr %1, i64 1432
  store i64 %56, ptr %57, align 8
  store i64 1, ptr %1, align 8
  br label %common.ret
}

declare dllimport win64cc void @RaiseException()

; Function Attrs: uwtable
define internal void @__pkb_seh_bridge_init() #6 {
entry:
  %0 = call win64cc ptr @AddVectoredExceptionHandler(i32 1, ptr nonnull @__pkb_seh_bridge)
  ret void
}

declare win64cc ptr @AddVectoredExceptionHandler(i32, ptr)

; Function Attrs: noinline uwtable
define internal win64cc range(i32 -1, 1) i32 @__pkb_seh_bridge(ptr %0) #5 {
entry:
  %state_init = load ptr, ptr %0, align 8
  %1 = getelementptr i8, ptr %0, i64 8
  %state_init1 = load ptr, ptr %1, align 8
  %.sroa.0 = alloca [31 x i64], align 16
  %.sroa.5 = alloca [122 x i64], align 16
  %2 = alloca [154 x i64], align 16
  %3 = alloca i64, align 8
  %4 = alloca i64, align 8
  %5 = alloca i64, align 8
  %6 = alloca ptr, align 8
  %7 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %8 = getelementptr inbounds nuw i8, ptr %7, i64 1408
  %9 = load i64, ptr %8, align 8
  %10 = getelementptr inbounds nuw i8, ptr %7, i64 1472
  %11 = load i64, ptr %10, align 8
  %12 = icmp eq i64 %9, 0
  %13 = icmp ne i64 %11, 0
  %14 = or i1 %12, %13
  br i1 %14, label %common.ret, label %code.check

common.ret:                                       ; preds = %search, %entry, %code.check, %walk.holds, %walk.advance, %taken.resume
  %common.ret.op = phi i32 [ -1, %taken.resume ], [ 0, %walk.advance ], [ 0, %walk.holds ], [ 0, %code.check ], [ 0, %entry ], [ %61, %search ]
  ret i32 %common.ret.op

code.check:                                       ; preds = %entry
  %15 = load i32, ptr %state_init, align 4
  %16 = add i32 %15, 1073741683
  %17 = icmp ult i32 %16, 9
  %18 = getelementptr inbounds nuw i8, ptr %state_init, i64 16
  %19 = load i64, ptr %18, align 8
  store ptr null, ptr %6, align 8
  %20 = call win64cc ptr @RtlPcToFileHeader(ptr nonnull @__pkb_seh_bridge, ptr nonnull %6)
  %21 = load ptr, ptr %6, align 8
  %22 = ptrtoint ptr %21 to i64
  %23 = getelementptr inbounds nuw i8, ptr %21, i64 60
  %24 = load i32, ptr %23, align 4
  %25 = zext i32 %24 to i64
  %26 = getelementptr inbounds nuw i8, ptr %21, i64 %25
  %27 = getelementptr inbounds nuw i8, ptr %26, i64 80
  %28 = load i32, ptr %27, align 4
  %29 = zext i32 %28 to i64
  %30 = sub i64 %19, %22
  %31 = icmp ult i64 %30, %29
  %32 = getelementptr inbounds nuw i8, ptr %state_init, i64 24
  %33 = load i32, ptr %32, align 4
  %34 = getelementptr inbounds nuw i8, ptr %state_init, i64 56
  %35 = load i64, ptr %34, align 8
  %36 = icmp eq i32 %15, -529697949
  %37 = icmp ugt i32 %33, 3
  %38 = and i1 %36, %37
  %39 = icmp ne i64 %35, 0
  %40 = and i1 %38, %39
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 16 dereferenceable(248) %.sroa.0, ptr noundef nonnull align 8 dereferenceable(248) %state_init1, i64 248, i1 false)
  %.sroa.4.0..sroa_idx = getelementptr inbounds nuw i8, ptr %state_init1, i64 248
  %.sroa.4.0.copyload = load i64, ptr %.sroa.4.0..sroa_idx, align 8
  %.sroa.5.0..sroa_idx = getelementptr inbounds nuw i8, ptr %state_init1, i64 256
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 16 dereferenceable(976) %.sroa.5, ptr noundef nonnull align 8 dereferenceable(976) %.sroa.5.0..sroa_idx, i64 976, i1 false)
  %41 = or i1 %17, %31
  %42 = or i1 %41, %40
  br i1 %42, label %walk, label %common.ret

walk:                                             ; preds = %walk.advance, %code.check
  %.sroa.4.0 = phi i64 [ %.sroa.4.0.copyload, %code.check ], [ %63, %walk.advance ]
  %depth = phi i32 [ 0, %code.check ], [ %67, %walk.advance ]
  %handled.below = phi i1 [ false, %code.check ], [ %70, %walk.advance ]
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 16 dereferenceable(248) %2, ptr noundef nonnull align 16 dereferenceable(248) %.sroa.0, i64 248, i1 false)
  %.sroa.4.0..sroa_idx2 = getelementptr inbounds nuw i8, ptr %2, i64 248
  store i64 %.sroa.4.0, ptr %.sroa.4.0..sroa_idx2, align 8
  %.sroa.5.0..sroa_idx8 = getelementptr inbounds nuw i8, ptr %2, i64 256
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 16 dereferenceable(976) %.sroa.5.0..sroa_idx8, ptr noundef nonnull align 16 dereferenceable(976) %.sroa.5, i64 976, i1 false)
  %43 = call win64cc ptr @RtlLookupFunctionEntry(i64 %.sroa.4.0, ptr nonnull %3, ptr null)
  %44 = icmp eq ptr %43, null
  br i1 %44, label %walk.leaf, label %walk.step

walk.step:                                        ; preds = %walk
  %45 = load i64, ptr %3, align 8
  %46 = call win64cc ptr @RtlVirtualUnwind(i32 3, i64 %45, i64 %.sroa.4.0, ptr nonnull %43, ptr nonnull %2, ptr nonnull %4, ptr nonnull %5, ptr null)
  %47 = icmp ne ptr %46, null
  %.phi.trans.insert = getelementptr inbounds nuw i8, ptr %2, i64 152
  %.pre = load i64, ptr %.phi.trans.insert, align 8
  br label %walk.stepped

walk.leaf:                                        ; preds = %walk
  %48 = getelementptr inbounds nuw i8, ptr %2, i64 152
  %49 = load i64, ptr %48, align 8
  %50 = inttoptr i64 %49 to ptr
  %51 = load i64, ptr %50, align 8
  store i64 %51, ptr %.sroa.4.0..sroa_idx2, align 8
  %52 = add i64 %49, 8
  store i64 %52, ptr %48, align 8
  store i64 %49, ptr %5, align 8
  br label %walk.stepped

walk.stepped:                                     ; preds = %walk.leaf, %walk.step
  %53 = phi i64 [ %.pre, %walk.step ], [ %52, %walk.leaf ]
  %frame.handler = phi i1 [ %47, %walk.step ], [ false, %walk.leaf ]
  %54 = icmp ugt i64 %53, %9
  br i1 %54, label %walk.holds, label %walk.advance

found:                                            ; preds = %walk.holds
  %55 = and i1 %40, %handled.below
  %56 = load i64, ptr %5, align 8
  %57 = getelementptr inbounds nuw i8, ptr %7, i64 8
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 8 dereferenceable(152) %57, ptr noundef nonnull align 8 dereferenceable(152) %state_init, i64 152, i1 false)
  %58 = getelementptr inbounds nuw i8, ptr %7, i64 176
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 16 dereferenceable(1232) %58, ptr noundef nonnull align 8 dereferenceable(1232) %state_init1, i64 1232, i1 false)
  %59 = getelementptr inbounds nuw i8, ptr %7, i64 160
  store ptr %57, ptr %59, align 8
  %60 = getelementptr inbounds nuw i8, ptr %7, i64 168
  store ptr %58, ptr %60, align 8
  br i1 %40, label %foreign.move, label %search

search:                                           ; preds = %foreign.copy, %foreign.move, %found
  store i64 0, ptr %7, align 8
  store i64 1, ptr %10, align 8
  %61 = call i32 @__pkb_seh_search()
  store i64 0, ptr %10, align 8
  %62 = icmp eq i32 %61, 1
  br i1 %62, label %taken, label %common.ret

taken:                                            ; preds = %search
  store i64 1, ptr %7, align 8
  br i1 %55, label %taken.unwind, label %taken.resume

walk.advance:                                     ; preds = %walk.stepped
  %63 = load i64, ptr %.sroa.4.0..sroa_idx2, align 8
  %64 = icmp ne i64 %63, 0
  %65 = icmp samesign ult i32 %depth, 64
  %66 = and i1 %64, %65
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 16 dereferenceable(248) %.sroa.0, ptr noundef nonnull align 16 dereferenceable(248) %2, i64 248, i1 false)
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 16 dereferenceable(976) %.sroa.5, ptr noundef nonnull align 16 dereferenceable(976) %.sroa.5.0..sroa_idx8, i64 976, i1 false)
  %67 = add nuw nsw i32 %depth, 1
  %68 = icmp ne i32 %depth, 0
  %69 = and i1 %frame.handler, %68
  %70 = or i1 %handled.below, %69
  br i1 %66, label %walk, label %common.ret

walk.holds:                                       ; preds = %walk.stepped
  %71 = icmp eq i32 %depth, 0
  br i1 %71, label %common.ret, label %found

foreign.move:                                     ; preds = %found
  %72 = getelementptr inbounds nuw i8, ptr %7, i64 72
  store i64 0, ptr %72, align 8
  %73 = getelementptr inbounds nuw i8, ptr %7, i64 56
  %74 = load i64, ptr %73, align 8
  %75 = inttoptr i64 %74 to ptr
  %76 = getelementptr inbounds nuw i8, ptr %75, i64 12
  %77 = load i32, ptr %76, align 4
  %78 = sext i32 %77 to i64
  %79 = add i64 %35, %78
  %80 = inttoptr i64 %79 to ptr
  %81 = getelementptr inbounds nuw i8, ptr %80, i64 4
  %82 = load i32, ptr %81, align 4
  %83 = sext i32 %82 to i64
  %84 = add i64 %35, %83
  %85 = inttoptr i64 %84 to ptr
  %86 = getelementptr inbounds nuw i8, ptr %85, i64 20
  %87 = load i32, ptr %86, align 4
  %88 = icmp eq i32 %87, 0
  br i1 %88, label %search, label %foreign.copy

foreign.copy:                                     ; preds = %foreign.move
  %89 = zext i32 %87 to i64
  %90 = call win64cc ptr @malloc(i64 %89)
  %91 = getelementptr inbounds nuw i8, ptr %7, i64 48
  %92 = load i64, ptr %91, align 8
  %93 = inttoptr i64 %92 to ptr
  call void @llvm.memcpy.p0.p0.i64(ptr align 1 %90, ptr align 1 %93, i64 %89, i1 false)
  %94 = ptrtoint ptr %90 to i64
  store i64 %94, ptr %91, align 8
  br label %search

taken.resume:                                     ; preds = %taken
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 8 dereferenceable(248) %state_init1, ptr noundef nonnull align 16 dereferenceable(248) %.sroa.0, i64 248, i1 false)
  store i64 %.sroa.4.0, ptr %.sroa.4.0..sroa_idx, align 8
  call void @llvm.memcpy.p0.p0.i64(ptr noundef nonnull align 8 dereferenceable(976) %.sroa.5.0..sroa_idx, ptr noundef nonnull align 16 dereferenceable(976) %.sroa.5, i64 976, i1 false)
  br label %common.ret

taken.unwind:                                     ; preds = %taken
  %95 = inttoptr i64 %56 to ptr
  %96 = inttoptr i64 %.sroa.4.0 to ptr
  call win64cc void @RtlUnwindEx(ptr %95, ptr %96, ptr nonnull %state_init, ptr null, ptr nonnull %2, ptr null) #14
  unreachable
}

declare win64cc ptr @RtlLookupFunctionEntry(i64, ptr, ptr)

declare win64cc ptr @RtlVirtualUnwind(i32, i64, i64, ptr, ptr, ptr, ptr, ptr)

declare win64cc ptr @RtlPcToFileHeader(ptr, ptr)

declare dllimport win64cc ptr @malloc(i64)

declare win64cc void @RtlUnwindEx(ptr, ptr, ptr, ptr, ptr, ptr)

declare dllimport win64cc void @printf()

declare dllimport win64cc void @puts()

declare dllimport win64cc void @__iob_func()

declare dllimport win64cc void @fflush()

declare dllimport win64cc void @exit()

declare dllimport win64cc void @signal()

declare dllimport win64cc void @abort()

declare dllimport win64cc void @DecodePointer()

declare dllimport win64cc void @EncodePointer()

declare dllimport win64cc void @_onexit()

declare dllimport win64cc void @GetSystemTimeAsFileTime()

declare dllimport win64cc void @GetCurrentProcessId()

declare dllimport win64cc void @GetCurrentThreadId()

declare dllimport win64cc void @GetTickCount()

declare dllimport win64cc void @QueryPerformanceCounter()

declare dllimport win64cc void @__initenv()

declare dllimport win64cc void @_exit()

declare dllimport win64cc void @_cexit()

declare dllimport win64cc void @_initterm_e()

declare dllimport win64cc void @_initterm()

declare dllimport win64cc void @_XcptFilter()

declare dllimport win64cc void @__set_app_type()

declare dllimport win64cc void @_fmode()

declare dllimport win64cc void @_commode()

declare dllimport win64cc void @__setusermatherr()

declare dllimport win64cc void @_configthreadlocale()

declare dllimport win64cc void @SetUnhandledExceptionFilter()

declare dllimport win64cc void @__getmainargs()

declare dllimport win64cc void @_lock()

declare dllimport win64cc void @__dllonexit()

declare dllimport win64cc void @_unlock()

; Function Attrs: cold noreturn nounwind memory(inaccessiblemem: write)
declare void @llvm.trap() #7

; Function Attrs: cold noinline uwtable
define internal void @__pkb_missing_block_handler() #8 {
entry:
  call void @llvm.trap()
  unreachable
}

declare dllimport win64cc void @_amsg_exit()

declare dllimport win64cc void @Sleep()

; Function Attrs: cold noinline uwtable
define internal void @__pkb_missing_block_handler.59() #8 {
entry:
  call void @llvm.trap()
  unreachable
}

declare dllimport win64cc void @"?terminate@@YAXXZ"()

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001240_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3) #9 {
entry:
  %0 = call win64cc i64 @sub_140001190_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3)
  %.not.i.i = icmp eq i64 %0, 0
  %1 = select i1 %.not.i.i, i64 4294967295, i64 0
  ret i64 %1
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001080_native(i64 %arg0) #10 {
entry:
  %puts.result.i.i = call win64cc i64 @puts(i64 %arg0) #15, !noalias !14
  ret i64 %puts.result.i.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400010c0_native(i64 %arg0, i64 %arg1) #10 {
entry:
  %0 = and i64 %arg0, 4294967295
  %1 = icmp eq i64 %0, 0
  br i1 %1, label %sub_1400010c0_native.abi.exit, label %2

2:                                                ; preds = %entry
  %signal.result.i.i = call win64cc i64 @signal(i64 22, i64 ptrtoint (ptr @sub_140001090_native to i64)) #15, !noalias !17
  %abort.result.i.i = call win64cc i64 @abort() #15, !noalias !17
  br label %sub_1400010c0_native.abi.exit

sub_1400010c0_native.abi.exit:                    ; preds = %entry, %2
  %state.sroa.136.0.i = phi i64 [ %arg1, %entry ], [ %abort.result.i.i, %2 ]
  ret i64 %state.sroa.136.0.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400017b0_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4) #10 {
entry:
  %_unlock.result.i.i = call win64cc i64 @_unlock(i64 8, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4) #15, !noalias !20
  ret i64 %_unlock.result.i.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001510_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3) #10 {
entry:
  %0 = call win64cc i64 @sub_1400016f4_native()
  %1 = call win64cc i64 @sub_1400012c0_native(i64 poison, i64 %arg1, i64 %arg2, i64 %arg3)
  ret i64 %1
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400016f4_native() #10 {
entry:
  %native_stack.shrunk.i = alloca [48 x i8], align 16, !pkb.native_stack.entry_sp !23
  %0 = load i64, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 24), align 8, !noalias !24
  %ptr.recover47.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 16
  store i64 0, ptr %ptr.recover47.i, align 8
  %1 = icmp eq i64 %0, 47936899621426
  br i1 %1, label %2, label %20

2:                                                ; preds = %entry
  %3 = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 8
  %4 = ptrtoint ptr %3 to i64
  %5 = add i64 %4, 8
  %GetSystemTimeAsFileTime.result.i.i = call win64cc i64 @GetSystemTimeAsFileTime(i64 %5) #15
  %6 = load i64, ptr %ptr.recover47.i, align 8
  %GetCurrentProcessId.result.i.i = call win64cc i64 @GetCurrentProcessId() #15
  %7 = and i64 %GetCurrentProcessId.result.i.i, 4294967295
  %8 = xor i64 %6, %7
  %GetCurrentThreadId.result.i.i = call win64cc i64 @GetCurrentThreadId() #15
  %9 = and i64 %GetCurrentThreadId.result.i.i, 4294967295
  %10 = xor i64 %8, %9
  %GetTickCount.result.i.i = call win64cc i64 @GetTickCount() #15
  %11 = add i64 %4, 16
  %12 = and i64 %GetTickCount.result.i.i, 4294967295
  %13 = xor i64 %10, %12
  %QueryPerformanceCounter.result.i.i = call win64cc i64 @QueryPerformanceCounter(i64 %11) #15
  %ptr.recover49.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 24
  %14 = load i64, ptr %ptr.recover49.i, align 8
  %15 = xor i64 %13, %14
  %16 = and i64 %15, 281474976710655
  %17 = icmp eq i64 %16, 47936899621426
  %18 = select i1 %17, i64 47936899621427, i64 %16
  store i64 %18, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 24), align 8, !noalias !24
  %19 = xor i64 %18, -1
  br label %sub_1400016f4_native.abi.exit

20:                                               ; preds = %entry
  %21 = xor i64 %0, -1
  br label %sub_1400016f4_native.abi.exit

sub_1400016f4_native.abi.exit:                    ; preds = %2, %20
  %storemerge.i = phi i64 [ %21, %20 ], [ %19, %2 ]
  %state.sroa.436.0.i = phi i64 [ %21, %20 ], [ 47936899621427, %2 ]
  store i64 %storemerge.i, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 32), align 8, !noalias !24
  ret i64 %state.sroa.436.0.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400012c0_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3) #10 {
entry:
  %0 = alloca [2 x i64], align 8
  %seh.node.i.i = alloca [3 x i64], align 8
  %native_stack.shrunk.i = alloca [144 x i8], align 16, !pkb.native_stack.entry_sp !27
  %1 = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 56
  call void @llvm.memset.p0.i64(ptr noundef nonnull align 8 dereferenceable(88) %1, i8 0, i64 88, i1 false), !pkb.stack_fill !28
  %2 = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 56
  %3 = ptrtoint ptr %2 to i64
  call void @llvm.lifetime.start.p0(i64 16, ptr nonnull %0)
  call void @llvm.lifetime.start.p0(i64 24, ptr nonnull %seh.node.i.i)
  %ptr.recover.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 64
  store i64 -2604246222170760229, ptr %ptr.recover.i, align 8
  %ptr.recover409.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 48
  store i64 -2604246222170760229, ptr %ptr.recover409.i, align 8
  %4 = add i64 %3, -40
  %teb.i.i = call i64 @__pkb_teb_base()
  %5 = add i64 %teb.i.i, 48
  %6 = inttoptr i64 %5 to ptr
  %7 = load i64, ptr %6, align 8
  %8 = add i64 %7, 8
  %9 = icmp ult i64 %8, 65536
  br i1 %9, label %seh.fault.i.i, label %entry.seh.cont.i_crit_edge.i

entry.seh.cont.i_crit_edge.i:                     ; preds = %entry
  %.pre455.i = ptrtoint ptr %seh.node.i.i to i64
  br label %seh.cont.i.i

seh.cont.i.i:                                     ; preds = %seh.continue.i.i, %entry.seh.cont.i_crit_edge.i
  %.pre-phi.i = phi i64 [ %.pre455.i, %entry.seh.cont.i_crit_edge.i ], [ %87, %seh.continue.i.i ]
  %10 = inttoptr i64 %8 to ptr
  %11 = load i64, ptr %10, align 8
  %12 = getelementptr inbounds nuw i8, ptr %seh.node.i.i, i64 8
  %13 = getelementptr inbounds nuw i8, ptr %seh.node.i.i, i64 16
  %ptr.recover410.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 8
  %14 = cmpxchg ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 104), i64 0, i64 %11 seq_cst seq_cst, align 8, !noalias !29
  %15 = extractvalue { i64, i1 } %14, 1
  br i1 %15, label %.critedge.i.i, label %_ZN12_GLOBAL__N_111CMPXCHG_RAXI3MnWImE2MnImE2RnImLb1EEEEP6MemoryS8_R5StateT_T0_T1_.exit.i.i

_ZN12_GLOBAL__N_111CMPXCHG_RAXI3MnWImE2MnImE2RnImLb1EEEEP6MemoryS8_R5StateT_T0_T1_.exit.i.i: ; preds = %seh.returned.i.i, %seh.cont.i.i
  %16 = phi { i64, i1 } [ %107, %seh.returned.i.i ], [ %14, %seh.cont.i.i ]
  %17 = extractvalue { i64, i1 } %16, 0
  %18 = icmp eq i64 %17, %11
  br i1 %18, label %.critedge.i.i, label %seh.cont2.i.i

seh.cont2.i.i:                                    ; preds = %_ZN12_GLOBAL__N_111CMPXCHG_RAXI3MnWImE2MnImE2RnImLb1EEEEP6MemoryS8_R5StateT_T0_T1_.exit.i.i
  %19 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %20 = getelementptr inbounds nuw i8, ptr %19, i64 1408
  %21 = load i64, ptr %20, align 8, !noalias !29
  store volatile i64 %21, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile ptr @__pkb_seh_desc.45, ptr %12, align 8, !noalias !29
  store volatile i64 %4, ptr %13, align 8, !noalias !29, !pkb.establisher_frame !28
  store volatile i64 %.pre-phi.i, ptr %20, align 8, !noalias !29
  store i64 5368713983, ptr %ptr.recover410.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %Sleep.result.i.i = call win64cc i64 @Sleep(i64 1000) #15
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %22 = load volatile i64, ptr %19, align 8, !noalias !29
  %.not.i.i = icmp eq i64 %22, 0
  br i1 %.not.i.i, label %seh.returned.i.i, label %seh.step6.i.i

.critedge.i.i:                                    ; preds = %seh.returned.i.i, %_ZN12_GLOBAL__N_111CMPXCHG_RAXI3MnWImE2MnImE2RnImLb1EEEEP6MemoryS8_R5StateT_T0_T1_.exit.i.i, %seh.cont.i.i
  %.lcssa.i = phi i1 [ true, %seh.cont.i.i ], [ false, %_ZN12_GLOBAL__N_111CMPXCHG_RAXI3MnWImE2MnImE2RnImLb1EEEEP6MemoryS8_R5StateT_T0_T1_.exit.i.i ], [ true, %seh.returned.i.i ]
  %23 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 96), align 4, !noalias !29
  switch i32 %23, label %31 [
    i32 1, label %seh.cont10.i.i
    i32 0, label %seh.cont19.i.i
  ]

seh.cont10.i.i:                                   ; preds = %.critedge.i.i
  %24 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %25 = getelementptr inbounds nuw i8, ptr %24, i64 1408
  %26 = load i64, ptr %25, align 8, !noalias !29
  store volatile i64 %26, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile ptr @__pkb_seh_desc.46, ptr %12, align 8, !noalias !29
  store volatile i64 %4, ptr %13, align 8, !noalias !29, !pkb.establisher_frame !28
  store volatile i64 %.pre-phi.i, ptr %25, align 8, !noalias !29
  store i64 5368714010, ptr %ptr.recover410.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %stack.param5.i.i = load i64, ptr %ptr.recover409.i, align 8, !pkb.call_site_stack_arg !28
  %stack.param6.i.i = load i64, ptr %2, align 8, !pkb.call_site_stack_arg !28
  %stack.param7.i.i = load i64, ptr %ptr.recover.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover412.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 72
  %stack.param8.i.i = load i64, ptr %ptr.recover412.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover413.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 80
  %stack.param9.i.i = load i64, ptr %ptr.recover413.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover414.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 88
  %stack.param10.i.i = load i64, ptr %ptr.recover414.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover415.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 96
  %stack.param11.i.i = load i64, ptr %ptr.recover415.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover416.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 104
  %stack.param12.i.i = load i64, ptr %ptr.recover416.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover417.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 112
  %stack.param13.i.i = load i64, ptr %ptr.recover417.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover418.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 120
  %stack.param14.i.i = load i64, ptr %ptr.recover418.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover419.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 128
  %stack.param15.i.i = load i64, ptr %ptr.recover419.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover420.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 136
  %stack.param16.i.i = load i64, ptr %ptr.recover420.i, align 8, !pkb.call_site_stack_arg !28
  %_amsg_exit.result.i.i = call win64cc i64 @_amsg_exit(i64 31, i64 %arg1, i64 %arg2, i64 %arg3, i64 %stack.param5.i.i, i64 %stack.param6.i.i, i64 %stack.param7.i.i, i64 %stack.param8.i.i, i64 %stack.param9.i.i, i64 %stack.param10.i.i, i64 %stack.param11.i.i, i64 %stack.param12.i.i, i64 %stack.param13.i.i, i64 %stack.param14.i.i, i64 %stack.param15.i.i, i64 %stack.param16.i.i) #15
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %27 = load volatile i64, ptr %24, align 8, !noalias !29
  %.not98.i.i = icmp eq i64 %27, 0
  br i1 %.not98.i.i, label %seh.returned12.i.i, label %seh.step15.i.i

28:                                               ; preds = %seh.returned21.i.i, %seh.returned12.i.i, %31
  %29 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 96), align 4, !noalias !29
  %30 = icmp eq i32 %29, 1
  br i1 %30, label %seh.cont28.i.i, label %37

31:                                               ; preds = %.critedge.i.i
  store i32 1, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 76), align 4, !noalias !29
  br label %28

seh.cont19.i.i:                                   ; preds = %.critedge.i.i
  store i32 1, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 96), align 4, !noalias !29
  %32 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %33 = getelementptr inbounds nuw i8, ptr %32, i64 1408
  %34 = load i64, ptr %33, align 8, !noalias !29
  store volatile i64 %34, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile ptr @__pkb_seh_desc.47, ptr %12, align 8, !noalias !29
  store volatile i64 %4, ptr %13, align 8, !noalias !29, !pkb.establisher_frame !28
  store volatile i64 %.pre-phi.i, ptr %33, align 8, !noalias !29
  store i64 5368714047, ptr %ptr.recover410.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %stack_arg.i.i = load i64, ptr %ptr.recover409.i, align 8, !pkb.call_site_stack_arg !28
  %stack_arg245.i.i = load i64, ptr %2, align 8, !pkb.call_site_stack_arg !28
  %stack_arg248.i.i = load i64, ptr %ptr.recover.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover422.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 72
  %stack_arg251.i.i = load i64, ptr %ptr.recover422.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover423.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 80
  %stack_arg254.i.i = load i64, ptr %ptr.recover423.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover424.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 88
  %stack_arg257.i.i = load i64, ptr %ptr.recover424.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover425.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 96
  %stack_arg260.i.i = load i64, ptr %ptr.recover425.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover426.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 104
  %stack_arg263.i.i = load i64, ptr %ptr.recover426.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover427.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 112
  %stack_arg266.i.i = load i64, ptr %ptr.recover427.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover428.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 120
  %stack_arg269.i.i = load i64, ptr %ptr.recover428.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover429.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 128
  %stack_arg272.i.i = load i64, ptr %ptr.recover429.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover430.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 136
  %stack_arg275.i.i = load i64, ptr %ptr.recover430.i, align 8, !pkb.call_site_stack_arg !28
  %35 = call win64cc i64 @sub_1400016e8_native(i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 8192), i64 320) to i64), i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 8192), i64 344) to i64), i64 %arg2, i64 %arg3, i64 %stack_arg.i.i, i64 %stack_arg245.i.i, i64 %stack_arg248.i.i, i64 %stack_arg251.i.i, i64 %stack_arg254.i.i, i64 %stack_arg257.i.i, i64 %stack_arg260.i.i, i64 %stack_arg263.i.i, i64 %stack_arg266.i.i, i64 %stack_arg269.i.i, i64 %stack_arg272.i.i, i64 %stack_arg275.i.i, i64 0)
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %36 = load volatile i64, ptr %32, align 8, !noalias !29
  %.not100.i.i = icmp eq i64 %36, 0
  br i1 %.not100.i.i, label %seh.returned21.i.i, label %seh.step24.i.i

37:                                               ; preds = %seh.returned30.i.i, %28
  %state.sroa.12711.sroa.49.4.i = phi i64 [ %state.sroa.12711.sroa.49.0.extract.shift381.i, %seh.returned30.i.i ], [ 0, %28 ]
  %state.sroa.12711.sroa.0.4.i = phi i32 [ %state.sroa.12711.sroa.0.0.extract.trunc288.i, %seh.returned30.i.i ], [ %29, %28 ]
  %38 = zext i32 %state.sroa.12711.sroa.0.4.i to i64
  %39 = or disjoint i64 %state.sroa.12711.sroa.49.4.i, %38
  br i1 %.lcssa.i, label %48, label %45

seh.cont28.i.i:                                   ; preds = %28
  %40 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %41 = getelementptr inbounds nuw i8, ptr %40, i64 1408
  %42 = load i64, ptr %41, align 8, !noalias !29
  store volatile i64 %42, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile ptr @__pkb_seh_desc.48, ptr %12, align 8, !noalias !29
  store volatile i64 %4, ptr %13, align 8, !noalias !29, !pkb.establisher_frame !28
  store volatile i64 %.pre-phi.i, ptr %41, align 8, !noalias !29
  store i64 5368714096, ptr %ptr.recover410.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %stack_arg283.i.i = load i64, ptr %ptr.recover409.i, align 8, !pkb.call_site_stack_arg !28
  %stack_arg286.i.i = load i64, ptr %2, align 8, !pkb.call_site_stack_arg !28
  %stack_arg289.i.i = load i64, ptr %ptr.recover.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover432.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 72
  %stack_arg292.i.i = load i64, ptr %ptr.recover432.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover433.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 80
  %stack_arg295.i.i = load i64, ptr %ptr.recover433.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover434.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 88
  %stack_arg298.i.i = load i64, ptr %ptr.recover434.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover435.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 96
  %stack_arg301.i.i = load i64, ptr %ptr.recover435.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover436.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 104
  %stack_arg304.i.i = load i64, ptr %ptr.recover436.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover437.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 112
  %stack_arg307.i.i = load i64, ptr %ptr.recover437.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover438.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 120
  %stack_arg310.i.i = load i64, ptr %ptr.recover438.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover439.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 128
  %stack_arg313.i.i = load i64, ptr %ptr.recover439.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover440.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 136
  %stack_arg316.i.i = load i64, ptr %ptr.recover440.i, align 8, !pkb.call_site_stack_arg !28
  %43 = call win64cc i64 @sub_1400016e2_native(i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 8192), i64 296) to i64), i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 8192), i64 312) to i64), i64 %arg2, i64 %arg3, i64 %stack_arg283.i.i, i64 %stack_arg286.i.i, i64 %stack_arg289.i.i, i64 %stack_arg292.i.i, i64 %stack_arg295.i.i, i64 %stack_arg298.i.i, i64 %stack_arg301.i.i, i64 %stack_arg304.i.i, i64 %stack_arg307.i.i, i64 %stack_arg310.i.i, i64 %stack_arg313.i.i, i64 %stack_arg316.i.i, i64 1)
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %44 = load volatile i64, ptr %40, align 8, !noalias !29
  %.not103.i.i = icmp eq i64 %44, 0
  br i1 %.not103.i.i, label %seh.returned30.i.i, label %seh.step33.i.i

45:                                               ; preds = %48, %37
  %merged.phi.i = phi i64 [ %39, %37 ], [ %49, %48 ]
  %46 = load i64, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 112), align 8, !noalias !29
  %47 = icmp eq i64 %46, 0
  br i1 %47, label %..seh.cont55_crit_edge.i_crit_edge.i, label %seh.cont37.i.i

..seh.cont55_crit_edge.i_crit_edge.i:             ; preds = %45
  %.pre.i = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %.phi.trans.insert.phi.trans.insert.i = getelementptr inbounds nuw i8, ptr %.pre.i, i64 1408
  %.pre408.pre.i = load i64, ptr %.phi.trans.insert.phi.trans.insert.i, align 8, !noalias !29
  br label %.seh.cont55_crit_edge.i.i

48:                                               ; preds = %37
  %49 = load i64, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 104), align 8, !noalias !29
  store i64 0, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 104), align 8, !noalias !29
  br label %45

.seh.cont55_crit_edge.i.i:                        ; preds = %seh.returned48.i.i, %seh.returned39.i.i, %..seh.cont55_crit_edge.i_crit_edge.i
  %.pre408.i = phi i64 [ %.pre408.pre.i, %..seh.cont55_crit_edge.i_crit_edge.i ], [ %155, %seh.returned48.i.i ], [ %145, %seh.returned39.i.i ]
  %.pre197.i.pre-phi.i = phi ptr [ %.pre.i, %..seh.cont55_crit_edge.i_crit_edge.i ], [ %54, %seh.returned48.i.i ], [ %54, %seh.returned39.i.i ]
  %state.sroa.35047.0.i = phi i64 [ %arg3, %..seh.cont55_crit_edge.i_crit_edge.i ], [ undef, %seh.returned48.i.i ], [ undef, %seh.returned39.i.i ]
  %50 = load i64, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 48), align 8, !noalias !29
  %.phi.trans.insert.i = getelementptr inbounds nuw i8, ptr %.pre197.i.pre-phi.i, i64 1408
  store i64 %50, ptr @__initenv, align 8
  %51 = load i64, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 56), align 8, !noalias !29
  store volatile i64 %.pre408.i, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile ptr @__pkb_seh_desc.52, ptr %12, align 8, !noalias !29
  store volatile i64 %4, ptr %13, align 8, !noalias !29, !pkb.establisher_frame !28
  store volatile i64 %.pre-phi.i, ptr %.phi.trans.insert.i, align 8, !noalias !29
  store i64 5368714202, ptr %ptr.recover410.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %52 = call win64cc i64 @sub_140001130_native(i64 poison, i64 %51, i64 %50, i64 %state.sroa.35047.0.i, i64 %50)
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %53 = load volatile i64, ptr %.pre197.i.pre-phi.i, align 8, !noalias !29
  %.not112.i.i = icmp eq i64 %53, 0
  br i1 %.not112.i.i, label %seh.returned68.i.i, label %seh.step71.i.i

seh.cont37.i.i:                                   ; preds = %45
  %54 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %55 = getelementptr inbounds nuw i8, ptr %54, i64 1408
  %56 = load i64, ptr %55, align 8, !noalias !29
  store volatile i64 %56, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile ptr @__pkb_seh_desc.49, ptr %12, align 8, !noalias !29
  store volatile i64 %4, ptr %13, align 8, !noalias !29, !pkb.establisher_frame !28
  store volatile i64 %.pre-phi.i, ptr %55, align 8, !noalias !29
  store i64 5368714141, ptr %ptr.recover410.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %57 = call win64cc i64 @sub_1400016a0_native(i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 112) to i64), i64 %merged.phi.i)
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %58 = load volatile i64, ptr %54, align 8, !noalias !29
  %.not107.i.i = icmp eq i64 %58, 0
  br i1 %.not107.i.i, label %seh.returned39.i.i, label %seh.step42.i.i

seh.cont46.i.i:                                   ; preds = %seh.returned39.i.i
  store volatile i64 %145, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile ptr @__pkb_seh_desc.50, ptr %12, align 8, !noalias !29
  store volatile i64 %4, ptr %13, align 8, !noalias !29, !pkb.establisher_frame !28
  store volatile i64 %.pre-phi.i, ptr %55, align 8, !noalias !29
  %59 = load i64, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 112), align 8, !noalias !29
  store i64 5368714160, ptr %ptr.recover410.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %fn.ptr.i.i = inttoptr i64 %59 to ptr
  %stack.param5330.i.i = load i64, ptr %ptr.recover409.i, align 8, !pkb.call_site_stack_arg !28
  %stack.param6333.i.i = load i64, ptr %2, align 8, !pkb.call_site_stack_arg !28
  %stack.param7336.i.i = load i64, ptr %ptr.recover.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover442.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 72
  %stack.param8339.i.i = load i64, ptr %ptr.recover442.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover443.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 80
  %stack.param9342.i.i = load i64, ptr %ptr.recover443.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover444.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 88
  %stack.param10345.i.i = load i64, ptr %ptr.recover444.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover445.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 96
  %stack.param11348.i.i = load i64, ptr %ptr.recover445.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover446.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 104
  %stack.param12351.i.i = load i64, ptr %ptr.recover446.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover447.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 112
  %stack.param13354.i.i = load i64, ptr %ptr.recover447.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover448.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 120
  %stack.param14357.i.i = load i64, ptr %ptr.recover448.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover449.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 128
  %stack.param15360.i.i = load i64, ptr %ptr.recover449.i, align 8, !pkb.call_site_stack_arg !28
  %ptr.recover450.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 136
  %stack.param16363.i.i = load i64, ptr %ptr.recover450.i, align 8, !pkb.call_site_stack_arg !28
  %60 = ptrtoint ptr %fn.ptr.i.i to i64
  %61 = call ptr @__pkb_translate_code(i64 %60)
  %indirect.result.i.i = call win64cc i64 %61(i64 0, i64 2, i64 0, i64 undef, i64 %stack.param5330.i.i, i64 %stack.param6333.i.i, i64 %stack.param7336.i.i, i64 %stack.param8339.i.i, i64 %stack.param9342.i.i, i64 %stack.param10345.i.i, i64 %stack.param11348.i.i, i64 %stack.param12351.i.i, i64 %stack.param13354.i.i, i64 %stack.param14357.i.i, i64 %stack.param15360.i.i, i64 %stack.param16363.i.i) #15, !pkb.overdeclared_call !28
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %62 = load volatile i64, ptr %54, align 8, !noalias !29
  %.not111.i.i = icmp eq i64 %62, 0
  br i1 %.not111.i.i, label %seh.returned48.i.i, label %seh.step51.i.i

63:                                               ; preds = %seh.returned77.i.i, %seh.returned68.i.i
  %state.sroa.12711.sroa.49.6.in.i = phi i64 [ %exit.result.i.i, %seh.returned77.i.i ], [ %52, %seh.returned68.i.i ]
  %64 = phi i64 [ %175, %seh.returned77.i.i ], [ %164, %seh.returned68.i.i ]
  %65 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 76), align 4, !noalias !29
  %66 = icmp eq i32 %65, 0
  br i1 %66, label %seh.cont84.i.i, label %sub_1400012c0_native.abi.exit

seh.cont75.i.i:                                   ; preds = %seh.returned68.i.i
  %67 = and i64 %52, 4294967295
  store volatile i64 %164, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile ptr @__pkb_seh_desc.53, ptr %12, align 8, !noalias !29
  store volatile i64 %4, ptr %13, align 8, !noalias !29, !pkb.establisher_frame !28
  store volatile i64 %.pre-phi.i, ptr %.phi.trans.insert.i, align 8, !noalias !29
  store i64 5368714225, ptr %ptr.recover410.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %exit.result.i.i = call win64cc i64 @exit(i64 %67) #15
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %68 = load volatile i64, ptr %.pre197.i.pre-phi.i, align 8, !noalias !29
  %.not114.i.i = icmp eq i64 %68, 0
  br i1 %.not114.i.i, label %seh.returned77.i.i, label %seh.step80.i.i

seh.cont84.i.i:                                   ; preds = %63
  store volatile i64 %64, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile ptr @__pkb_seh_desc.54, ptr %12, align 8, !noalias !29
  store volatile i64 %4, ptr %13, align 8, !noalias !29, !pkb.establisher_frame !28
  store volatile i64 %.pre-phi.i, ptr %.phi.trans.insert.i, align 8, !noalias !29
  store i64 5368714240, ptr %ptr.recover410.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %_cexit.result.i.i = call win64cc i64 @_cexit() #15
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %69 = load volatile i64, ptr %.pre197.i.pre-phi.i, align 8, !noalias !29
  %.not116.i.i = icmp eq i64 %69, 0
  br i1 %.not116.i.i, label %seh.returned86.i.i, label %seh.step89.i.i

block_140001408.i.i:                              ; preds = %seh.enter88.i.i, %seh.enter79.i.i, %seh.enter70.i.i, %seh.enter50.i.i, %seh.enter41.i.i, %seh.enter32.i.i, %seh.enter23.i.i, %seh.enter14.i.i, %seh.enter5.i.i, %seh.enter.i.i
  %state.sroa.12711.sroa.49.1.in.in.in.i = phi ptr [ %98, %seh.enter.i.i ], [ %188, %seh.enter88.i.i ], [ %177, %seh.enter79.i.i ], [ %168, %seh.enter70.i.i ], [ %157, %seh.enter50.i.i ], [ %148, %seh.enter41.i.i ], [ %138, %seh.enter32.i.i ], [ %119, %seh.enter14.i.i ], [ %129, %seh.enter23.i.i ], [ %110, %seh.enter5.i.i ]
  %state.sroa.12711.sroa.49.1.in.in.i = load i64, ptr %state.sroa.12711.sroa.49.1.in.in.in.i, align 8, !noalias !29
  %state.sroa.12711.sroa.0.1.i = trunc i64 %state.sroa.12711.sroa.49.1.in.in.i to i32
  store i32 %state.sroa.12711.sroa.0.1.i, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 72), align 4, !noalias !29
  %70 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 44), align 4, !noalias !29
  %71 = icmp eq i32 %70, 0
  br i1 %71, label %75, label %72

72:                                               ; preds = %block_140001408.i.i
  %73 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 76), align 4, !noalias !29
  %74 = icmp eq i32 %73, 0
  br i1 %74, label %77, label %sub_1400012c0_native.abi.exit

75:                                               ; preds = %block_140001408.i.i
  %76 = and i64 %state.sroa.12711.sroa.49.1.in.in.i, 4294967295
  %ptr.recover452.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 8
  store i64 5368714271, ptr %ptr.recover452.i, align 8
  %_exit.result.i.i = call win64cc i64 @_exit(i64 %76) #15
  call void asm sideeffect "int3", ""() #15
  call void @__pkb_missing_block_handler() #15
  br label %sub_1400012c0_native.abi.exit

77:                                               ; preds = %72
  %ptr.recover453.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 8
  store i64 5368714287, ptr %ptr.recover453.i, align 8
  %_cexit.result234.i.i = call win64cc i64 @_cexit() #15
  %78 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 72), align 4, !noalias !29
  %79 = zext i32 %78 to i64
  br label %sub_1400012c0_native.abi.exit

seh.fault.i.i:                                    ; preds = %entry
  store i64 0, ptr %0, align 8, !noalias !29
  %80 = getelementptr inbounds nuw i8, ptr %0, i64 8
  store i64 %8, ptr %80, align 8, !noalias !29
  %81 = ptrtoint ptr %0 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368713939, i32 2, i64 %81) #15
  %82 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %82, align 8, !noalias !29
  %83 = getelementptr inbounds nuw i8, ptr %82, i64 1408
  %84 = load i64, ptr %83, align 8, !noalias !29
  store i64 %84, ptr %seh.node.i.i, align 8, !noalias !29
  %85 = getelementptr inbounds nuw i8, ptr %seh.node.i.i, i64 8
  store ptr @__pkb_seh_desc, ptr %85, align 8, !noalias !29
  %86 = getelementptr inbounds nuw i8, ptr %seh.node.i.i, i64 16
  store i64 %4, ptr %86, align 8, !noalias !29, !pkb.establisher_frame !28
  %87 = ptrtoint ptr %seh.node.i.i to i64
  store i64 %87, ptr %83, align 8, !noalias !29
  %88 = call i32 @__pkb_seh_search() #15
  %89 = icmp eq i32 %88, 1
  br i1 %89, label %seh.step.i.i, label %seh.notfound.i.i

seh.nohandler.i.i:                                ; preds = %seh.notfound.i.i
  %90 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %90, ptr %83, align 8, !noalias !29
  %91 = getelementptr inbounds nuw i8, ptr %82, i64 8
  %92 = load i32, ptr %91, align 4, !noalias !29
  %93 = getelementptr inbounds nuw i8, ptr %82, i64 32
  %94 = load i32, ptr %93, align 4, !noalias !29
  %95 = getelementptr inbounds nuw i8, ptr %82, i64 40
  call win64cc void @RaiseException(i32 %92, i32 1, i32 %94, ptr nonnull %95) #16
  unreachable

seh.notfound.i.i:                                 ; preds = %seh.fault.i.i
  %96 = icmp slt i32 %88, 0
  br i1 %96, label %seh.continue.i.i, label %seh.nohandler.i.i

seh.enter.i.i:                                    ; preds = %seh.step.mine.i.i
  store i64 0, ptr %82, align 8, !noalias !29
  %97 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %97, ptr %83, align 8, !noalias !29
  %98 = getelementptr inbounds nuw i8, ptr %82, i64 1432
  br label %block_140001408.i.i

seh.step.i.i:                                     ; preds = %seh.fault.i.i
  %99 = getelementptr inbounds nuw i8, ptr %82, i64 1416
  %100 = load i64, ptr %99, align 8, !noalias !29
  %101 = icmp eq i64 %100, %87
  br i1 %101, label %seh.step.mine.i.i, label %seh.step.body.i.i

seh.step.body.i.i:                                ; preds = %seh.step.mine.i.i, %seh.step.i.i
  %102 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %102, ptr %83, align 8, !noalias !29
  br label %sub_1400012c0_native.abi.exit

seh.step.mine.i.i:                                ; preds = %seh.step.i.i
  %103 = getelementptr inbounds nuw i8, ptr %82, i64 1424
  %104 = load i64, ptr %103, align 8, !noalias !29
  %cond133.i.i = icmp eq i64 %104, 0
  br i1 %cond133.i.i, label %seh.enter.i.i, label %seh.step.body.i.i

seh.continue.i.i:                                 ; preds = %seh.notfound.i.i
  %105 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %105, ptr %83, align 8, !noalias !29
  br label %seh.cont.i.i

seh.returned.i.i:                                 ; preds = %seh.cont2.i.i
  %106 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile i64 %106, ptr %20, align 8, !noalias !29
  %107 = cmpxchg ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 104), i64 0, i64 %11 seq_cst seq_cst, align 8, !noalias !29
  %108 = extractvalue { i64, i1 } %107, 1
  br i1 %108, label %.critedge.i.i, label %_ZN12_GLOBAL__N_111CMPXCHG_RAXI3MnWImE2MnImE2RnImLb1EEEEP6MemoryS8_R5StateT_T0_T1_.exit.i.i

seh.enter5.i.i:                                   ; preds = %seh.step.mine8.i.i
  store i64 0, ptr %19, align 8, !noalias !29
  %109 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %109, ptr %20, align 8, !noalias !29
  %110 = getelementptr inbounds nuw i8, ptr %19, i64 1432
  br label %block_140001408.i.i

seh.step6.i.i:                                    ; preds = %seh.cont2.i.i
  %111 = getelementptr inbounds nuw i8, ptr %19, i64 1416
  %112 = load i64, ptr %111, align 8, !noalias !29
  %113 = icmp eq i64 %112, %.pre-phi.i
  br i1 %113, label %seh.step.mine8.i.i, label %seh.step.body7.i.i

seh.step.body7.i.i:                               ; preds = %seh.step.mine8.i.i, %seh.step6.i.i
  %114 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %114, ptr %20, align 8, !noalias !29
  br label %sub_1400012c0_native.abi.exit

seh.step.mine8.i.i:                               ; preds = %seh.step6.i.i
  %115 = getelementptr inbounds nuw i8, ptr %19, i64 1424
  %116 = load i64, ptr %115, align 8, !noalias !29
  %cond132.i.i = icmp eq i64 %116, 0
  br i1 %cond132.i.i, label %seh.enter5.i.i, label %seh.step.body7.i.i

seh.returned12.i.i:                               ; preds = %seh.cont10.i.i
  %117 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile i64 %117, ptr %25, align 8, !noalias !29
  br label %28

seh.enter14.i.i:                                  ; preds = %seh.step.mine17.i.i
  store i64 0, ptr %24, align 8, !noalias !29
  %118 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %118, ptr %25, align 8, !noalias !29
  %119 = getelementptr inbounds nuw i8, ptr %24, i64 1432
  br label %block_140001408.i.i

seh.step15.i.i:                                   ; preds = %seh.cont10.i.i
  %120 = getelementptr inbounds nuw i8, ptr %24, i64 1416
  %121 = load i64, ptr %120, align 8, !noalias !29
  %122 = icmp eq i64 %121, %.pre-phi.i
  br i1 %122, label %seh.step.mine17.i.i, label %seh.step.body16.i.i

seh.step.body16.i.i:                              ; preds = %seh.step.mine17.i.i, %seh.step15.i.i
  %123 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %123, ptr %25, align 8, !noalias !29
  br label %sub_1400012c0_native.abi.exit

seh.step.mine17.i.i:                              ; preds = %seh.step15.i.i
  %124 = getelementptr inbounds nuw i8, ptr %24, i64 1424
  %125 = load i64, ptr %124, align 8, !noalias !29
  %cond.i.i = icmp eq i64 %125, 0
  br i1 %cond.i.i, label %seh.enter14.i.i, label %seh.step.body16.i.i

seh.returned21.i.i:                               ; preds = %seh.cont19.i.i
  %126 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile i64 %126, ptr %33, align 8, !noalias !29
  %127 = and i64 %35, 4294967295
  %.not406.i = icmp eq i64 %127, 0
  br i1 %.not406.i, label %28, label %sub_1400012c0_native.abi.exit

seh.enter23.i.i:                                  ; preds = %seh.step.mine26.i.i
  store i64 0, ptr %32, align 8, !noalias !29
  %128 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %128, ptr %33, align 8, !noalias !29
  %129 = getelementptr inbounds nuw i8, ptr %32, i64 1432
  br label %block_140001408.i.i

seh.step24.i.i:                                   ; preds = %seh.cont19.i.i
  %130 = getelementptr inbounds nuw i8, ptr %32, i64 1416
  %131 = load i64, ptr %130, align 8, !noalias !29
  %132 = icmp eq i64 %131, %.pre-phi.i
  br i1 %132, label %seh.step.mine26.i.i, label %seh.step.body25.i.i

seh.step.body25.i.i:                              ; preds = %seh.step.mine26.i.i, %seh.step24.i.i
  %133 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %133, ptr %33, align 8, !noalias !29
  br label %sub_1400012c0_native.abi.exit

seh.step.mine26.i.i:                              ; preds = %seh.step24.i.i
  %134 = getelementptr inbounds nuw i8, ptr %32, i64 1424
  %135 = load i64, ptr %134, align 8, !noalias !29
  %cond131.i.i = icmp eq i64 %135, 0
  br i1 %cond131.i.i, label %seh.enter23.i.i, label %seh.step.body25.i.i

seh.returned30.i.i:                               ; preds = %seh.cont28.i.i
  %state.sroa.12711.sroa.49.0.extract.shift381.i = and i64 %43, -4294967296
  %state.sroa.12711.sroa.0.0.extract.trunc288.i = trunc i64 %43 to i32
  %136 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile i64 %136, ptr %41, align 8, !noalias !29
  store i32 2, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 96), align 4, !noalias !29
  br label %37

seh.enter32.i.i:                                  ; preds = %seh.step.mine35.i.i
  store i64 0, ptr %40, align 8, !noalias !29
  %137 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %137, ptr %41, align 8, !noalias !29
  %138 = getelementptr inbounds nuw i8, ptr %40, i64 1432
  br label %block_140001408.i.i

seh.step33.i.i:                                   ; preds = %seh.cont28.i.i
  %139 = getelementptr inbounds nuw i8, ptr %40, i64 1416
  %140 = load i64, ptr %139, align 8, !noalias !29
  %141 = icmp eq i64 %140, %.pre-phi.i
  br i1 %141, label %seh.step.mine35.i.i, label %seh.step.body34.i.i

seh.step.body34.i.i:                              ; preds = %seh.step.mine35.i.i, %seh.step33.i.i
  %142 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %142, ptr %41, align 8, !noalias !29
  br label %sub_1400012c0_native.abi.exit

seh.step.mine35.i.i:                              ; preds = %seh.step33.i.i
  %143 = getelementptr inbounds nuw i8, ptr %40, i64 1424
  %144 = load i64, ptr %143, align 8, !noalias !29
  %cond124.i.i = icmp eq i64 %144, 0
  br i1 %cond124.i.i, label %seh.enter32.i.i, label %seh.step.body34.i.i

seh.returned39.i.i:                               ; preds = %seh.cont37.i.i
  %145 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile i64 %145, ptr %55, align 8, !noalias !29
  %146 = and i64 %57, 4294967295
  %.not407.i = icmp eq i64 %146, 0
  br i1 %.not407.i, label %.seh.cont55_crit_edge.i.i, label %seh.cont46.i.i

seh.enter41.i.i:                                  ; preds = %seh.step.mine44.i.i
  store i64 0, ptr %54, align 8, !noalias !29
  %147 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %147, ptr %55, align 8, !noalias !29
  %148 = getelementptr inbounds nuw i8, ptr %54, i64 1432
  br label %block_140001408.i.i

seh.step42.i.i:                                   ; preds = %seh.cont37.i.i
  %149 = getelementptr inbounds nuw i8, ptr %54, i64 1416
  %150 = load i64, ptr %149, align 8, !noalias !29
  %151 = icmp eq i64 %150, %.pre-phi.i
  br i1 %151, label %seh.step.mine44.i.i, label %seh.step.body43.i.i

seh.step.body43.i.i:                              ; preds = %seh.step.mine44.i.i, %seh.step42.i.i
  %152 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %152, ptr %55, align 8, !noalias !29
  br label %sub_1400012c0_native.abi.exit

seh.step.mine44.i.i:                              ; preds = %seh.step42.i.i
  %153 = getelementptr inbounds nuw i8, ptr %54, i64 1424
  %154 = load i64, ptr %153, align 8, !noalias !29
  %cond129.i.i = icmp eq i64 %154, 0
  br i1 %cond129.i.i, label %seh.enter41.i.i, label %seh.step.body43.i.i

seh.returned48.i.i:                               ; preds = %seh.cont46.i.i
  %155 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile i64 %155, ptr %55, align 8, !noalias !29
  br label %.seh.cont55_crit_edge.i.i

seh.enter50.i.i:                                  ; preds = %seh.step.mine53.i.i
  store i64 0, ptr %54, align 8, !noalias !29
  %156 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %156, ptr %55, align 8, !noalias !29
  %157 = getelementptr inbounds nuw i8, ptr %54, i64 1432
  br label %block_140001408.i.i

seh.step51.i.i:                                   ; preds = %seh.cont46.i.i
  %158 = getelementptr inbounds nuw i8, ptr %54, i64 1416
  %159 = load i64, ptr %158, align 8, !noalias !29
  %160 = icmp eq i64 %159, %.pre-phi.i
  br i1 %160, label %seh.step.mine53.i.i, label %seh.step.body52.i.i

seh.step.body52.i.i:                              ; preds = %seh.step.mine53.i.i, %seh.step51.i.i
  %161 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %161, ptr %55, align 8, !noalias !29
  br label %sub_1400012c0_native.abi.exit

seh.step.mine53.i.i:                              ; preds = %seh.step51.i.i
  %162 = getelementptr inbounds nuw i8, ptr %54, i64 1424
  %163 = load i64, ptr %162, align 8, !noalias !29
  %cond130.i.i = icmp eq i64 %163, 0
  br i1 %cond130.i.i, label %seh.enter50.i.i, label %seh.step.body52.i.i

seh.returned68.i.i:                               ; preds = %.seh.cont55_crit_edge.i.i
  %state.sroa.12711.sroa.0.0.extract.trunc283.i = trunc i64 %52 to i32
  %164 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile i64 %164, ptr %.phi.trans.insert.i, align 8, !noalias !29
  store i32 %state.sroa.12711.sroa.0.0.extract.trunc283.i, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 72), align 4, !noalias !29
  %165 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 44), align 4, !noalias !29
  %166 = icmp eq i32 %165, 0
  br i1 %166, label %seh.cont75.i.i, label %63

seh.enter70.i.i:                                  ; preds = %seh.step.mine73.i.i
  store i64 0, ptr %.pre197.i.pre-phi.i, align 8, !noalias !29
  %167 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %167, ptr %.phi.trans.insert.i, align 8, !noalias !29
  %168 = getelementptr inbounds nuw i8, ptr %.pre197.i.pre-phi.i, i64 1432
  br label %block_140001408.i.i

seh.step71.i.i:                                   ; preds = %.seh.cont55_crit_edge.i.i
  %169 = getelementptr inbounds nuw i8, ptr %.pre197.i.pre-phi.i, i64 1416
  %170 = load i64, ptr %169, align 8, !noalias !29
  %171 = icmp eq i64 %170, %.pre-phi.i
  br i1 %171, label %seh.step.mine73.i.i, label %seh.step.body72.i.i

seh.step.body72.i.i:                              ; preds = %seh.step.mine73.i.i, %seh.step71.i.i
  %172 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %172, ptr %.phi.trans.insert.i, align 8, !noalias !29
  br label %sub_1400012c0_native.abi.exit

seh.step.mine73.i.i:                              ; preds = %seh.step71.i.i
  %173 = getelementptr inbounds nuw i8, ptr %.pre197.i.pre-phi.i, i64 1424
  %174 = load i64, ptr %173, align 8, !noalias !29
  %cond125.i.i = icmp eq i64 %174, 0
  br i1 %cond125.i.i, label %seh.enter70.i.i, label %seh.step.body72.i.i

seh.returned77.i.i:                               ; preds = %seh.cont75.i.i
  %175 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile i64 %175, ptr %.phi.trans.insert.i, align 8, !noalias !29
  br label %63

seh.enter79.i.i:                                  ; preds = %seh.step.mine82.i.i
  store i64 0, ptr %.pre197.i.pre-phi.i, align 8, !noalias !29
  %176 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %176, ptr %.phi.trans.insert.i, align 8, !noalias !29
  %177 = getelementptr inbounds nuw i8, ptr %.pre197.i.pre-phi.i, i64 1432
  br label %block_140001408.i.i

seh.step80.i.i:                                   ; preds = %seh.cont75.i.i
  %178 = getelementptr inbounds nuw i8, ptr %.pre197.i.pre-phi.i, i64 1416
  %179 = load i64, ptr %178, align 8, !noalias !29
  %180 = icmp eq i64 %179, %.pre-phi.i
  br i1 %180, label %seh.step.mine82.i.i, label %seh.step.body81.i.i

seh.step.body81.i.i:                              ; preds = %seh.step.mine82.i.i, %seh.step80.i.i
  %181 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %181, ptr %.phi.trans.insert.i, align 8, !noalias !29
  br label %sub_1400012c0_native.abi.exit

seh.step.mine82.i.i:                              ; preds = %seh.step80.i.i
  %182 = getelementptr inbounds nuw i8, ptr %.pre197.i.pre-phi.i, i64 1424
  %183 = load i64, ptr %182, align 8, !noalias !29
  %cond126.i.i = icmp eq i64 %183, 0
  br i1 %cond126.i.i, label %seh.enter79.i.i, label %seh.step.body81.i.i

seh.returned86.i.i:                               ; preds = %seh.cont84.i.i
  %184 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store volatile i64 %184, ptr %.phi.trans.insert.i, align 8, !noalias !29
  %185 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 72), align 4, !noalias !29
  %186 = zext i32 %185 to i64
  br label %sub_1400012c0_native.abi.exit

seh.enter88.i.i:                                  ; preds = %seh.step.mine91.i.i
  store i64 0, ptr %.pre197.i.pre-phi.i, align 8, !noalias !29
  %187 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %187, ptr %.phi.trans.insert.i, align 8, !noalias !29
  %188 = getelementptr inbounds nuw i8, ptr %.pre197.i.pre-phi.i, i64 1432
  br label %block_140001408.i.i

seh.step89.i.i:                                   ; preds = %seh.cont84.i.i
  %189 = getelementptr inbounds nuw i8, ptr %.pre197.i.pre-phi.i, i64 1416
  %190 = load i64, ptr %189, align 8, !noalias !29
  %191 = icmp eq i64 %190, %.pre-phi.i
  br i1 %191, label %seh.step.mine91.i.i, label %seh.step.body90.i.i

seh.step.body90.i.i:                              ; preds = %seh.step.mine91.i.i, %seh.step89.i.i
  %192 = load i64, ptr %seh.node.i.i, align 8, !noalias !29
  store i64 %192, ptr %.phi.trans.insert.i, align 8, !noalias !29
  br label %sub_1400012c0_native.abi.exit

seh.step.mine91.i.i:                              ; preds = %seh.step89.i.i
  %193 = getelementptr inbounds nuw i8, ptr %.pre197.i.pre-phi.i, i64 1424
  %194 = load i64, ptr %193, align 8, !noalias !29
  %cond127.i.i = icmp eq i64 %194, 0
  br i1 %cond127.i.i, label %seh.enter88.i.i, label %seh.step.body90.i.i

sub_1400012c0_native.abi.exit:                    ; preds = %63, %72, %75, %77, %seh.step.body.i.i, %seh.step.body7.i.i, %seh.step.body16.i.i, %seh.returned21.i.i, %seh.step.body25.i.i, %seh.step.body34.i.i, %seh.step.body43.i.i, %seh.step.body52.i.i, %seh.step.body72.i.i, %seh.step.body81.i.i, %seh.returned86.i.i, %seh.step.body90.i.i
  %merged.phi454.i = phi i64 [ %_exit.result.i.i, %75 ], [ %79, %77 ], [ %state.sroa.12711.sroa.49.1.in.in.i, %72 ], [ 255, %seh.returned21.i.i ], [ %186, %seh.returned86.i.i ], [ %state.sroa.12711.sroa.49.6.in.i, %63 ], [ %7, %seh.step.body.i.i ], [ %_cexit.result.i.i, %seh.step.body90.i.i ], [ %exit.result.i.i, %seh.step.body81.i.i ], [ %52, %seh.step.body72.i.i ], [ %indirect.result.i.i, %seh.step.body52.i.i ], [ %57, %seh.step.body43.i.i ], [ %43, %seh.step.body34.i.i ], [ %_amsg_exit.result.i.i, %seh.step.body16.i.i ], [ %35, %seh.step.body25.i.i ], [ %Sleep.result.i.i, %seh.step.body7.i.i ]
  call void @llvm.lifetime.end.p0(i64 16, ptr nonnull %0)
  call void @llvm.lifetime.end.p0(i64 24, ptr nonnull %seh.node.i.i)
  ret i64 %merged.phi454.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400016e8_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4, i64 %arg5, i64 %arg6, i64 %arg7, i64 %arg8, i64 %arg9, i64 %arg10, i64 %arg11, i64 %arg12, i64 %arg13, i64 %arg14, i64 %arg15, i64 %arg16) #10 {
entry:
  %0 = load volatile i8, ptr @__pkb_seh_bridge_anchor, align 1, !noalias !32
  %.not.i.i = icmp eq i8 %0, 0
  br i1 %.not.i.i, label %bridge.body.i.i, label %sub_1400016e8_native.abi.exit

bridge.body.i.i:                                  ; preds = %entry
  %_initterm_e.result.i.i = call win64cc i64 @_initterm_e(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4, i64 %arg5, i64 %arg6, i64 %arg7, i64 %arg8, i64 %arg9, i64 %arg10, i64 %arg11, i64 %arg12, i64 %arg13, i64 %arg14, i64 %arg15) #15, !noalias !32
  br label %sub_1400016e8_native.abi.exit

sub_1400016e8_native.abi.exit:                    ; preds = %entry, %bridge.body.i.i
  %state.sroa.1.0.i = phi i64 [ %_initterm_e.result.i.i, %bridge.body.i.i ], [ %arg16, %entry ]
  ret i64 %state.sroa.1.0.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400016e2_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4, i64 %arg5, i64 %arg6, i64 %arg7, i64 %arg8, i64 %arg9, i64 %arg10, i64 %arg11, i64 %arg12, i64 %arg13, i64 %arg14, i64 %arg15, i64 %arg16) #10 {
entry:
  %0 = load volatile i8, ptr @__pkb_seh_bridge_anchor, align 1, !noalias !35
  %.not.i.i = icmp eq i8 %0, 0
  br i1 %.not.i.i, label %bridge.body.i.i, label %sub_1400016e2_native.abi.exit

bridge.body.i.i:                                  ; preds = %entry
  %_initterm.result.i.i = call win64cc i64 @_initterm(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4, i64 %arg5, i64 %arg6, i64 %arg7, i64 %arg8, i64 %arg9, i64 %arg10, i64 %arg11, i64 %arg12, i64 %arg13, i64 %arg14, i64 %arg15) #15, !noalias !35
  br label %sub_1400016e2_native.abi.exit

sub_1400016e2_native.abi.exit:                    ; preds = %entry, %bridge.body.i.i
  %state.sroa.1.0.i = phi i64 [ %_initterm.result.i.i, %bridge.body.i.i ], [ %arg16, %entry ]
  ret i64 %state.sroa.1.0.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400016a0_native(i64 %arg0, i64 %arg1) #10 {
entry:
  %native_stack.shrunk.i = alloca [96 x i8], align 16, !pkb.native_stack.entry_sp !27
  %0 = load volatile i8, ptr @__pkb_seh_bridge_anchor, align 1, !noalias !38
  %.not.i.i = icmp eq i8 %0, 0
  br i1 %.not.i.i, label %bridge.body.i.i, label %sub_1400016a0_native.abi.exit

bridge.body.i.i:                                  ; preds = %entry
  %1 = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 56
  %2 = ptrtoint ptr %1 to i64
  %seh.node.i.i = alloca [3 x i64], align 8
  %3 = alloca [2 x i64], align 8
  %4 = add i64 %2, -40
  %5 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %6 = getelementptr inbounds nuw i8, ptr %5, i64 1408
  %7 = load i64, ptr %6, align 8, !noalias !38
  store volatile i64 %7, ptr %seh.node.i.i, align 8, !noalias !38
  %8 = getelementptr inbounds nuw i8, ptr %seh.node.i.i, i64 8
  store volatile ptr @__pkb_seh_desc.55, ptr %8, align 8, !noalias !38
  %9 = getelementptr inbounds nuw i8, ptr %seh.node.i.i, i64 16
  store volatile i64 %4, ptr %9, align 8, !noalias !38, !pkb.establisher_frame !28
  %10 = ptrtoint ptr %seh.node.i.i to i64
  store volatile i64 %10, ptr %6, align 8, !noalias !38
  %ptr.recover.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i, i64 8
  store i64 5368714934, ptr %ptr.recover.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %11 = call win64cc i64 @sub_140001620_native(i64 ptrtoint (ptr @.image.0x140002000 to i64), i64 %arg1)
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %12 = load volatile i64, ptr %5, align 8, !noalias !38
  %.not18.i.i = icmp eq i64 %12, 0
  br i1 %.not18.i.i, label %seh.returned.i.i, label %seh.step.i.i

seh.cont3.i.i:                                    ; preds = %seh.returned.i.i
  %13 = sub i64 %arg0, ptrtoint (ptr @.image.0x140002000 to i64)
  store volatile i64 %21, ptr %seh.node.i.i, align 8, !noalias !38
  store volatile ptr @__pkb_seh_desc.56, ptr %8, align 8, !noalias !38
  store volatile i64 %4, ptr %9, align 8, !noalias !38, !pkb.establisher_frame !28
  store volatile i64 %10, ptr %6, align 8, !noalias !38
  store i64 5368714952, ptr %ptr.recover.i, align 8
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %14 = call win64cc i64 @sub_140001650_native(i64 ptrtoint (ptr @.image.0x140002000 to i64), i64 %13, i64 %11)
  call void asm sideeffect "# pkb seh bridge", "~{memory}"() #15
  %15 = load volatile i64, ptr %5, align 8, !noalias !38
  %.not21.i.i = icmp eq i64 %15, 0
  br i1 %.not21.i.i, label %seh.returned5.i.i, label %seh.step8.i.i

16:                                               ; preds = %seh.returned5.i.i
  %17 = add i64 %14, 36
  %18 = icmp ult i64 %17, 65536
  br i1 %18, label %seh.fault.i.i, label %seh.cont12.i.i

seh.cont12.i.i:                                   ; preds = %seh.continue.i.i, %16
  %19 = inttoptr i64 %17 to ptr
  %20 = load i32, ptr %19, align 4
  %isnotneg.i = icmp sgt i32 %20, -1
  %state.sroa.417.sroa.0.0.extract.trunc65.i = zext i1 %isnotneg.i to i64
  br label %sub_1400016a0_native.abi.exit

seh.returned.i.i:                                 ; preds = %bridge.body.i.i
  %21 = load i64, ptr %seh.node.i.i, align 8, !noalias !38
  store volatile i64 %21, ptr %6, align 8, !noalias !38
  %22 = and i64 %11, 4294967295
  %.not.i = icmp eq i64 %22, 0
  br i1 %.not.i, label %sub_1400016a0_native.abi.exit, label %seh.cont3.i.i

seh.enter.i.i:                                    ; preds = %seh.step.mine.i.i
  store i64 0, ptr %5, align 8, !noalias !38
  %23 = load i64, ptr %seh.node.i.i, align 8, !noalias !38
  store i64 %23, ptr %6, align 8, !noalias !38
  br label %sub_1400016a0_native.abi.exit

seh.step.i.i:                                     ; preds = %bridge.body.i.i
  %24 = getelementptr inbounds nuw i8, ptr %5, i64 1416
  %25 = load i64, ptr %24, align 8, !noalias !38
  %26 = icmp eq i64 %25, %10
  br i1 %26, label %seh.step.mine.i.i, label %seh.step.body.i.i

seh.step.body.i.i:                                ; preds = %seh.step.mine.i.i, %seh.step.i.i
  %27 = load i64, ptr %seh.node.i.i, align 8, !noalias !38
  store i64 %27, ptr %6, align 8, !noalias !38
  br label %sub_1400016a0_native.abi.exit

seh.step.mine.i.i:                                ; preds = %seh.step.i.i
  %28 = getelementptr inbounds nuw i8, ptr %5, i64 1424
  %29 = load i64, ptr %28, align 8, !noalias !38
  %cond.i.i = icmp eq i64 %29, 0
  br i1 %cond.i.i, label %seh.enter.i.i, label %seh.step.body.i.i

seh.returned5.i.i:                                ; preds = %seh.cont3.i.i
  %30 = load i64, ptr %seh.node.i.i, align 8, !noalias !38
  store volatile i64 %30, ptr %6, align 8, !noalias !38
  %.not125.i = icmp eq i64 %14, 0
  br i1 %.not125.i, label %sub_1400016a0_native.abi.exit, label %16

seh.enter7.i.i:                                   ; preds = %seh.step.mine10.i.i
  store i64 0, ptr %5, align 8, !noalias !38
  %31 = load i64, ptr %seh.node.i.i, align 8, !noalias !38
  store i64 %31, ptr %6, align 8, !noalias !38
  br label %sub_1400016a0_native.abi.exit

seh.step8.i.i:                                    ; preds = %seh.cont3.i.i
  %32 = getelementptr inbounds nuw i8, ptr %5, i64 1416
  %33 = load i64, ptr %32, align 8, !noalias !38
  %34 = icmp eq i64 %33, %10
  br i1 %34, label %seh.step.mine10.i.i, label %seh.step.body9.i.i

seh.step.body9.i.i:                               ; preds = %seh.step.mine10.i.i, %seh.step8.i.i
  %35 = load i64, ptr %seh.node.i.i, align 8, !noalias !38
  store i64 %35, ptr %6, align 8, !noalias !38
  br label %sub_1400016a0_native.abi.exit

seh.step.mine10.i.i:                              ; preds = %seh.step8.i.i
  %36 = getelementptr inbounds nuw i8, ptr %5, i64 1424
  %37 = load i64, ptr %36, align 8, !noalias !38
  %cond27.i.i = icmp eq i64 %37, 0
  br i1 %cond27.i.i, label %seh.enter7.i.i, label %seh.step.body9.i.i

seh.fault.i.i:                                    ; preds = %16
  store i64 0, ptr %3, align 8, !noalias !38
  %38 = getelementptr inbounds nuw i8, ptr %3, i64 8
  store i64 %17, ptr %38, align 8, !noalias !38
  %39 = ptrtoint ptr %3 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368714957, i32 2, i64 %39) #15
  store i64 0, ptr %5, align 8, !noalias !38
  %40 = load i64, ptr %6, align 8, !noalias !38
  store i64 %40, ptr %seh.node.i.i, align 8, !noalias !38
  store ptr @__pkb_seh_desc.57, ptr %8, align 8, !noalias !38
  store i64 %4, ptr %9, align 8, !noalias !38, !pkb.establisher_frame !28
  store i64 %10, ptr %6, align 8, !noalias !38
  %41 = call i32 @__pkb_seh_search() #15
  %42 = icmp eq i32 %41, 1
  br i1 %42, label %seh.step15.i.i, label %seh.notfound.i.i

seh.nohandler.i.i:                                ; preds = %seh.notfound.i.i
  %43 = load i64, ptr %seh.node.i.i, align 8, !noalias !38
  store i64 %43, ptr %6, align 8, !noalias !38
  %44 = getelementptr inbounds nuw i8, ptr %5, i64 8
  %45 = load i32, ptr %44, align 4, !noalias !38
  %46 = getelementptr inbounds nuw i8, ptr %5, i64 32
  %47 = load i32, ptr %46, align 4, !noalias !38
  %48 = getelementptr inbounds nuw i8, ptr %5, i64 40
  call win64cc void @RaiseException(i32 %45, i32 1, i32 %47, ptr nonnull %48) #16
  unreachable

seh.notfound.i.i:                                 ; preds = %seh.fault.i.i
  %49 = icmp slt i32 %41, 0
  br i1 %49, label %seh.continue.i.i, label %seh.nohandler.i.i

seh.enter14.i.i:                                  ; preds = %seh.step.mine17.i.i
  store i64 0, ptr %5, align 8, !noalias !38
  %50 = load i64, ptr %seh.node.i.i, align 8, !noalias !38
  store i64 %50, ptr %6, align 8, !noalias !38
  br label %sub_1400016a0_native.abi.exit

seh.step15.i.i:                                   ; preds = %seh.fault.i.i
  %51 = getelementptr inbounds nuw i8, ptr %5, i64 1416
  %52 = load i64, ptr %51, align 8, !noalias !38
  %53 = icmp eq i64 %52, %10
  br i1 %53, label %seh.step.mine17.i.i, label %seh.step.body16.i.i

seh.step.body16.i.i:                              ; preds = %seh.step.mine17.i.i, %seh.step15.i.i
  %54 = load i64, ptr %seh.node.i.i, align 8, !noalias !38
  store i64 %54, ptr %6, align 8, !noalias !38
  br label %sub_1400016a0_native.abi.exit

seh.step.mine17.i.i:                              ; preds = %seh.step15.i.i
  %55 = getelementptr inbounds nuw i8, ptr %5, i64 1424
  %56 = load i64, ptr %55, align 8, !noalias !38
  %cond28.i.i = icmp eq i64 %56, 0
  br i1 %cond28.i.i, label %seh.enter14.i.i, label %seh.step.body16.i.i

seh.continue.i.i:                                 ; preds = %seh.notfound.i.i
  %57 = load i64, ptr %seh.node.i.i, align 8, !noalias !38
  store i64 %57, ptr %6, align 8, !noalias !38
  br label %seh.cont12.i.i

sub_1400016a0_native.abi.exit:                    ; preds = %entry, %seh.cont12.i.i, %seh.returned.i.i, %seh.enter.i.i, %seh.step.body.i.i, %seh.returned5.i.i, %seh.enter7.i.i, %seh.step.body9.i.i, %seh.enter14.i.i, %seh.step.body16.i.i
  %merged.phi.i = phi i64 [ %arg1, %entry ], [ %state.sroa.417.sroa.0.0.extract.trunc65.i, %seh.cont12.i.i ], [ 0, %seh.returned5.i.i ], [ %11, %seh.returned.i.i ], [ 0, %seh.enter14.i.i ], [ 0, %seh.enter7.i.i ], [ 0, %seh.enter.i.i ], [ %14, %seh.step.body16.i.i ], [ %14, %seh.step.body9.i.i ], [ %11, %seh.step.body.i.i ]
  ret i64 %merged.phi.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001620_native(i64 %arg0, i64 %arg1) #10 {
entry:
  %0 = load volatile i8, ptr @__pkb_seh_bridge_anchor, align 1, !noalias !41
  %.not.i.i = icmp eq i8 %0, 0
  br i1 %.not.i.i, label %bridge.body.i.i, label %sub_140001620_native.abi.exit

bridge.body.i.i:                                  ; preds = %entry
  %1 = alloca [2 x i64], align 8
  %2 = alloca [2 x i64], align 8
  %3 = alloca [2 x i64], align 8
  %4 = alloca [2 x i64], align 8
  %5 = icmp ult i64 %arg0, 65536
  br i1 %5, label %seh.fault.i.i, label %seh.cont.i.i

seh.cont.i.i:                                     ; preds = %seh.notfound.i.i, %bridge.body.i.i
  %6 = inttoptr i64 %arg0 to ptr
  %7 = load i16, ptr %6, align 2, !noalias !41
  %8 = icmp eq i16 %7, 23117
  br i1 %8, label %9, label %sub_140001620_native.abi.exit

9:                                                ; preds = %seh.cont.i.i
  %10 = add i64 %arg0, 60
  %11 = icmp ult i64 %10, 65536
  br i1 %11, label %seh.fault3.i.i, label %seh.cont2.i.i

seh.cont2.i.i:                                    ; preds = %seh.notfound5.i.i, %9
  %12 = inttoptr i64 %10 to ptr
  %13 = load i32, ptr %12, align 4, !noalias !41
  %14 = sext i32 %13 to i64
  %15 = add i64 %arg0, %14
  %16 = icmp ult i64 %15, 65536
  br i1 %16, label %seh.fault10.i.i, label %seh.cont9.i.i

seh.cont9.i.i:                                    ; preds = %seh.notfound12.i.i, %seh.cont2.i.i
  %17 = inttoptr i64 %15 to ptr
  %18 = load i32, ptr %17, align 4, !noalias !41
  %19 = icmp eq i32 %18, 17744
  br i1 %19, label %20, label %sub_140001620_native.abi.exit

20:                                               ; preds = %seh.cont9.i.i
  %21 = add i64 %15, 24
  %22 = icmp ult i64 %21, 65536
  br i1 %22, label %seh.fault17.i.i, label %seh.cont16.i.i

seh.cont16.i.i:                                   ; preds = %seh.notfound19.i.i, %20
  %23 = inttoptr i64 %21 to ptr
  %24 = load i16, ptr %23, align 2, !noalias !41
  %25 = icmp eq i16 %24, 523
  %26 = zext i1 %25 to i64
  br label %sub_140001620_native.abi.exit

seh.fault.i.i:                                    ; preds = %bridge.body.i.i
  store i64 0, ptr %1, align 8, !noalias !41
  %27 = getelementptr inbounds nuw i8, ptr %1, i64 8
  store i64 %arg0, ptr %27, align 8, !noalias !41
  %28 = ptrtoint ptr %1 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368714792, i32 2, i64 %28) #15, !noalias !41
  %29 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %29, align 8, !noalias !41
  %30 = call i32 @__pkb_seh_search() #15, !noalias !41
  %31 = icmp eq i32 %30, 1
  br i1 %31, label %sub_140001620_native.abi.exit, label %seh.notfound.i.i

seh.unhandled.i.i:                                ; preds = %seh.notfound19.i.i, %seh.notfound12.i.i, %seh.notfound5.i.i, %seh.notfound.i.i
  %.pre-phi36.i.i = phi ptr [ %52, %seh.notfound19.i.i ], [ %46, %seh.notfound12.i.i ], [ %40, %seh.notfound5.i.i ], [ %29, %seh.notfound.i.i ]
  %32 = getelementptr inbounds nuw i8, ptr %.pre-phi36.i.i, i64 8
  %33 = load i32, ptr %32, align 4, !noalias !41
  %34 = getelementptr inbounds nuw i8, ptr %.pre-phi36.i.i, i64 32
  %35 = load i32, ptr %34, align 4, !noalias !41
  %36 = getelementptr inbounds nuw i8, ptr %.pre-phi36.i.i, i64 40
  call win64cc void @RaiseException(i32 %33, i32 1, i32 %35, ptr nonnull %36) #16, !noalias !41
  unreachable

seh.notfound.i.i:                                 ; preds = %seh.fault.i.i
  %37 = icmp slt i32 %30, 0
  br i1 %37, label %seh.cont.i.i, label %seh.unhandled.i.i

seh.fault3.i.i:                                   ; preds = %9
  store i64 0, ptr %2, align 8, !noalias !41
  %38 = getelementptr inbounds nuw i8, ptr %2, i64 8
  store i64 %10, ptr %38, align 8, !noalias !41
  %39 = ptrtoint ptr %2 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368714800, i32 2, i64 %39) #15, !noalias !41
  %40 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %40, align 8, !noalias !41
  %41 = call i32 @__pkb_seh_search() #15, !noalias !41
  %42 = icmp eq i32 %41, 1
  br i1 %42, label %sub_140001620_native.abi.exit, label %seh.notfound5.i.i

seh.notfound5.i.i:                                ; preds = %seh.fault3.i.i
  %43 = icmp slt i32 %41, 0
  br i1 %43, label %seh.cont2.i.i, label %seh.unhandled.i.i

seh.fault10.i.i:                                  ; preds = %seh.cont2.i.i
  store i64 0, ptr %3, align 8, !noalias !41
  %44 = getelementptr inbounds nuw i8, ptr %3, i64 8
  store i64 %15, ptr %44, align 8, !noalias !41
  %45 = ptrtoint ptr %3 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368714809, i32 2, i64 %45) #15, !noalias !41
  %46 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %46, align 8, !noalias !41
  %47 = call i32 @__pkb_seh_search() #15, !noalias !41
  %48 = icmp eq i32 %47, 1
  br i1 %48, label %sub_140001620_native.abi.exit, label %seh.notfound12.i.i

seh.notfound12.i.i:                               ; preds = %seh.fault10.i.i
  %49 = icmp slt i32 %47, 0
  br i1 %49, label %seh.cont9.i.i, label %seh.unhandled.i.i

seh.fault17.i.i:                                  ; preds = %20
  store i64 0, ptr %4, align 8, !noalias !41
  %50 = getelementptr inbounds nuw i8, ptr %4, i64 8
  store i64 %21, ptr %50, align 8, !noalias !41
  %51 = ptrtoint ptr %4 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368714822, i32 2, i64 %51) #15, !noalias !41
  %52 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %52, align 8, !noalias !41
  %53 = call i32 @__pkb_seh_search() #15, !noalias !41
  %54 = icmp eq i32 %53, 1
  br i1 %54, label %sub_140001620_native.abi.exit, label %seh.notfound19.i.i

seh.notfound19.i.i:                               ; preds = %seh.fault17.i.i
  %55 = icmp slt i32 %53, 0
  br i1 %55, label %seh.cont16.i.i, label %seh.unhandled.i.i

sub_140001620_native.abi.exit:                    ; preds = %entry, %seh.cont.i.i, %seh.cont9.i.i, %seh.cont16.i.i, %seh.fault.i.i, %seh.fault3.i.i, %seh.fault10.i.i, %seh.fault17.i.i
  %merged.phi.i = phi i64 [ %arg1, %entry ], [ 0, %seh.cont.i.i ], [ %26, %seh.cont16.i.i ], [ 0, %seh.cont9.i.i ], [ %arg0, %seh.fault.i.i ], [ %arg0, %seh.fault3.i.i ], [ 0, %seh.fault10.i.i ], [ 0, %seh.fault17.i.i ]
  ret i64 %merged.phi.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001650_native(i64 %arg0, i64 %arg1, i64 %arg2) #10 {
entry:
  %0 = load volatile i8, ptr @__pkb_seh_bridge_anchor, align 1, !noalias !44
  %.not.i.i = icmp eq i8 %0, 0
  br i1 %.not.i.i, label %bridge.body.i.i, label %sub_140001650_native.abi.exit

bridge.body.i.i:                                  ; preds = %entry
  %1 = alloca [2 x i64], align 8
  %2 = alloca [2 x i64], align 8
  %3 = alloca [2 x i64], align 8
  %4 = alloca [2 x i64], align 8
  %5 = alloca [2 x i64], align 8
  %6 = add i64 %arg0, 60
  %7 = icmp ult i64 %6, 65536
  br i1 %7, label %seh.fault.i.i, label %seh.cont.i.i

seh.cont.i.i:                                     ; preds = %seh.notfound.i.i, %bridge.body.i.i
  %8 = inttoptr i64 %6 to ptr
  %9 = load i32, ptr %8, align 4
  %10 = sext i32 %9 to i64
  %11 = add i64 %arg0, %10
  %12 = add i64 %11, 20
  %13 = icmp ult i64 %12, 65536
  br i1 %13, label %seh.fault3.i.i, label %seh.cont2.i.i

seh.cont2.i.i:                                    ; preds = %seh.notfound5.i.i, %seh.cont.i.i
  %14 = inttoptr i64 %12 to ptr
  %15 = load i16, ptr %14, align 2
  %16 = zext i16 %15 to i64
  %17 = add i64 %11, 6
  %18 = icmp ult i64 %17, 65536
  br i1 %18, label %seh.fault10.i.i, label %seh.cont9.i.i

seh.cont9.i.i:                                    ; preds = %seh.notfound12.i.i, %seh.cont2.i.i
  %19 = inttoptr i64 %17 to ptr
  %20 = load i16, ptr %19, align 2
  %state.sroa.9520.sroa.0.0.extract.trunc.i = zext i16 %20 to i32
  %21 = icmp eq i16 %20, 0
  br i1 %21, label %sub_140001650_native.abi.exit, label %seh.cont9._crit_edge.i.i

seh.cont9._crit_edge.i.i:                         ; preds = %seh.cont9.i.i
  %22 = add i64 %11, %16
  %23 = add i64 %22, 24
  %24 = getelementptr inbounds nuw i8, ptr %4, i64 8
  %25 = ptrtoint ptr %4 to i64
  %26 = getelementptr inbounds nuw i8, ptr %5, i64 8
  %27 = ptrtoint ptr %5 to i64
  br label %28

28:                                               ; preds = %36, %seh.cont9._crit_edge.i.i
  %state.sroa.8918.0.i = phi i32 [ 0, %seh.cont9._crit_edge.i.i ], [ %37, %36 ]
  %state.sroa.436.0.i = phi i64 [ %16, %seh.cont9._crit_edge.i.i ], [ %state.sroa.436.1.i, %36 ]
  %29 = phi i64 [ %23, %seh.cont9._crit_edge.i.i ], [ %38, %36 ]
  %30 = add i64 %29, 12
  %31 = icmp ult i64 %30, 65536
  br i1 %31, label %seh.fault17.i.i, label %seh.cont16.i.i

seh.cont16.i.i:                                   ; preds = %seh.notfound19.i.i, %28
  %32 = inttoptr i64 %30 to ptr
  %33 = load i32, ptr %32, align 4
  %34 = zext i32 %33 to i64
  %35 = icmp ult i64 %arg1, %34
  br i1 %35, label %36, label %40

36:                                               ; preds = %seh.cont23.i.i, %seh.cont16.i.i
  %state.sroa.436.1.i = phi i64 [ %state.sroa.436.0.i, %seh.cont16.i.i ], [ %46, %seh.cont23.i.i ]
  %37 = add nuw i32 %state.sroa.8918.0.i, 1
  %38 = add i64 %29, 40
  %39 = icmp ult i32 %37, %state.sroa.9520.sroa.0.0.extract.trunc.i
  br i1 %39, label %28, label %sub_140001650_native.abi.exit

40:                                               ; preds = %seh.cont16.i.i
  %41 = add i64 %29, 8
  %42 = icmp ult i64 %41, 65536
  br i1 %42, label %seh.fault24.i.i, label %seh.cont23.i.i

seh.cont23.i.i:                                   ; preds = %seh.notfound26.i.i, %40
  %43 = inttoptr i64 %41 to ptr
  %44 = load i32, ptr %43, align 4
  %45 = add i32 %33, %44
  %46 = zext i32 %45 to i64
  %47 = icmp ult i64 %arg1, %46
  br i1 %47, label %sub_140001650_native.abi.exit, label %36

seh.fault.i.i:                                    ; preds = %bridge.body.i.i
  store i64 0, ptr %1, align 8, !noalias !44
  %48 = getelementptr inbounds nuw i8, ptr %1, i64 8
  store i64 %6, ptr %48, align 8, !noalias !44
  %49 = ptrtoint ptr %1 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368714832, i32 2, i64 %49) #15
  %50 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %50, align 8, !noalias !44
  %51 = call i32 @__pkb_seh_search() #15
  %52 = icmp eq i32 %51, 1
  br i1 %52, label %sub_140001650_native.abi.exit, label %seh.notfound.i.i

seh.unhandled.i.i:                                ; preds = %seh.notfound26.i.i, %seh.notfound19.i.i, %seh.notfound12.i.i, %seh.notfound5.i.i, %seh.notfound.i.i
  %.pre-phi61.i.i = phi ptr [ %67, %seh.notfound12.i.i ], [ %61, %seh.notfound5.i.i ], [ %50, %seh.notfound.i.i ], [ %71, %seh.notfound19.i.i ], [ %75, %seh.notfound26.i.i ]
  %53 = getelementptr inbounds nuw i8, ptr %.pre-phi61.i.i, i64 8
  %54 = load i32, ptr %53, align 4, !noalias !44
  %55 = getelementptr inbounds nuw i8, ptr %.pre-phi61.i.i, i64 32
  %56 = load i32, ptr %55, align 4, !noalias !44
  %57 = getelementptr inbounds nuw i8, ptr %.pre-phi61.i.i, i64 40
  call win64cc void @RaiseException(i32 %54, i32 1, i32 %56, ptr nonnull %57) #16
  unreachable

seh.notfound.i.i:                                 ; preds = %seh.fault.i.i
  %58 = icmp slt i32 %51, 0
  br i1 %58, label %seh.cont.i.i, label %seh.unhandled.i.i

seh.fault3.i.i:                                   ; preds = %seh.cont.i.i
  store i64 0, ptr %2, align 8, !noalias !44
  %59 = getelementptr inbounds nuw i8, ptr %2, i64 8
  store i64 %12, ptr %59, align 8, !noalias !44
  %60 = ptrtoint ptr %2 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368714845, i32 2, i64 %60) #15
  %61 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %61, align 8, !noalias !44
  %62 = call i32 @__pkb_seh_search() #15
  %63 = icmp eq i32 %62, 1
  br i1 %63, label %sub_140001650_native.abi.exit, label %seh.notfound5.i.i

seh.notfound5.i.i:                                ; preds = %seh.fault3.i.i
  %64 = icmp slt i32 %62, 0
  br i1 %64, label %seh.cont2.i.i, label %seh.unhandled.i.i

seh.fault10.i.i:                                  ; preds = %seh.cont2.i.i
  store i64 0, ptr %3, align 8, !noalias !44
  %65 = getelementptr inbounds nuw i8, ptr %3, i64 8
  store i64 %17, ptr %65, align 8, !noalias !44
  %66 = ptrtoint ptr %3 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368714850, i32 2, i64 %66) #15
  %67 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %67, align 8, !noalias !44
  %68 = call i32 @__pkb_seh_search() #15
  %69 = icmp eq i32 %68, 1
  br i1 %69, label %sub_140001650_native.abi.exit, label %seh.notfound12.i.i

seh.notfound12.i.i:                               ; preds = %seh.fault10.i.i
  %70 = icmp slt i32 %68, 0
  br i1 %70, label %seh.cont9.i.i, label %seh.unhandled.i.i

seh.fault17.i.i:                                  ; preds = %28
  store i64 0, ptr %4, align 8, !noalias !44
  store i64 %30, ptr %24, align 8, !noalias !44
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368714865, i32 2, i64 %25) #15
  %71 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %71, align 8, !noalias !44
  %72 = call i32 @__pkb_seh_search() #15
  %73 = icmp eq i32 %72, 1
  br i1 %73, label %sub_140001650_native.abi.exit, label %seh.notfound19.i.i

seh.notfound19.i.i:                               ; preds = %seh.fault17.i.i
  %74 = icmp slt i32 %72, 0
  br i1 %74, label %seh.cont16.i.i, label %seh.unhandled.i.i

seh.fault24.i.i:                                  ; preds = %40
  store i64 0, ptr %5, align 8, !noalias !44
  store i64 %41, ptr %26, align 8, !noalias !44
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368714873, i32 2, i64 %27) #15
  %75 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %75, align 8, !noalias !44
  %76 = call i32 @__pkb_seh_search() #15
  %77 = icmp eq i32 %76, 1
  br i1 %77, label %sub_140001650_native.abi.exit, label %seh.notfound26.i.i

seh.notfound26.i.i:                               ; preds = %seh.fault24.i.i
  %78 = icmp slt i32 %76, 0
  br i1 %78, label %seh.cont23.i.i, label %seh.unhandled.i.i

sub_140001650_native.abi.exit:                    ; preds = %entry, %seh.cont9.i.i, %36, %seh.cont23.i.i, %seh.fault.i.i, %seh.fault3.i.i, %seh.fault10.i.i, %seh.fault17.i.i, %seh.fault24.i.i
  %state.sroa.436.3.i = phi i64 [ %arg2, %entry ], [ 0, %seh.cont9.i.i ], [ %arg2, %seh.fault.i.i ], [ %arg2, %seh.fault3.i.i ], [ %16, %seh.fault10.i.i ], [ %state.sroa.436.0.i, %seh.fault24.i.i ], [ %state.sroa.436.0.i, %seh.fault17.i.i ], [ %29, %seh.cont23.i.i ], [ 0, %36 ]
  ret i64 %state.sroa.436.3.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400017cb_native(i64 %arg0, i64 %arg1) #11 {
entry:
  %0 = alloca [2 x i64], align 8
  %1 = alloca [2 x i64], align 8
  call void @llvm.lifetime.start.p0(i64 16, ptr nonnull %0)
  call void @llvm.lifetime.start.p0(i64 16, ptr nonnull %1)
  %2 = icmp ult i64 %arg0, 65536
  br i1 %2, label %seh.fault.i.i, label %seh.cont.i.i

seh.cont.i.i:                                     ; preds = %seh.notfound.i.i, %entry
  %3 = inttoptr i64 %arg0 to ptr
  %4 = load i64, ptr %3, align 8, !noalias !47
  %5 = icmp ult i64 %4, 65536
  br i1 %5, label %seh.fault3.i.i, label %seh.cont2.i.i

seh.cont2.i.i:                                    ; preds = %seh.notfound5.i.i, %seh.cont.i.i
  %6 = inttoptr i64 %4 to ptr
  %7 = load i32, ptr %6, align 4, !noalias !47
  %8 = zext i32 %7 to i64
  %9 = call win64cc i64 @sub_140001610_native(i64 %8, i64 %arg0)
  br label %sub_1400017cb_native.abi.exit

seh.fault.i.i:                                    ; preds = %entry
  store i64 0, ptr %0, align 8, !noalias !47
  %10 = getelementptr inbounds nuw i8, ptr %0, i64 8
  store i64 %arg0, ptr %10, align 8, !noalias !47
  %11 = ptrtoint ptr %0 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368715220, i32 2, i64 %11) #15, !noalias !47
  %12 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %12, align 8, !noalias !47
  %13 = call i32 @__pkb_seh_search() #15, !noalias !47
  %14 = icmp eq i32 %13, 1
  br i1 %14, label %sub_1400017cb_native.abi.exit, label %seh.notfound.i.i

seh.unhandled.i.i:                                ; preds = %seh.notfound5.i.i, %seh.notfound.i.i
  %.pre-phi.i.i = phi ptr [ %23, %seh.notfound5.i.i ], [ %12, %seh.notfound.i.i ]
  %15 = getelementptr inbounds nuw i8, ptr %.pre-phi.i.i, i64 8
  %16 = load i32, ptr %15, align 4, !noalias !47
  %17 = getelementptr inbounds nuw i8, ptr %.pre-phi.i.i, i64 32
  %18 = load i32, ptr %17, align 4, !noalias !47
  %19 = getelementptr inbounds nuw i8, ptr %.pre-phi.i.i, i64 40
  call win64cc void @RaiseException(i32 %16, i32 1, i32 %18, ptr nonnull %19) #16, !noalias !47
  unreachable

seh.notfound.i.i:                                 ; preds = %seh.fault.i.i
  %20 = icmp slt i32 %13, 0
  br i1 %20, label %seh.cont.i.i, label %seh.unhandled.i.i

seh.fault3.i.i:                                   ; preds = %seh.cont.i.i
  store i64 0, ptr %1, align 8, !noalias !47
  %21 = getelementptr inbounds nuw i8, ptr %1, i64 8
  store i64 %4, ptr %21, align 8, !noalias !47
  %22 = ptrtoint ptr %1 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368715226, i32 2, i64 %22) #15, !noalias !47
  %23 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %23, align 8, !noalias !47
  %24 = call i32 @__pkb_seh_search() #15, !noalias !47
  %25 = icmp eq i32 %24, 1
  br i1 %25, label %sub_1400017cb_native.abi.exit, label %seh.notfound5.i.i

seh.notfound5.i.i:                                ; preds = %seh.fault3.i.i
  %26 = icmp slt i32 %24, 0
  br i1 %26, label %seh.cont2.i.i, label %seh.unhandled.i.i

sub_1400017cb_native.abi.exit:                    ; preds = %seh.cont2.i.i, %seh.fault.i.i, %seh.fault3.i.i
  %state.sroa.136.1.i = phi i64 [ %9, %seh.cont2.i.i ], [ %arg1, %seh.fault.i.i ], [ %4, %seh.fault3.i.i ]
  call void @llvm.lifetime.end.p0(i64 16, ptr nonnull %0)
  call void @llvm.lifetime.end.p0(i64 16, ptr nonnull %1)
  ret i64 %state.sroa.136.1.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001610_native(i64 %arg0, i64 %arg1) #10 {
entry:
  %_XcptFilter.result.i.i = call win64cc i64 @_XcptFilter(i64 %arg0, i64 %arg1) #15, !noalias !50
  ret i64 %_XcptFilter.result.i.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400017f0_native(i64 %arg0, i64 %arg1) #11 {
entry:
  %0 = alloca [2 x i64], align 8
  %1 = alloca [2 x i64], align 8
  call void @llvm.lifetime.start.p0(i64 16, ptr nonnull %0)
  call void @llvm.lifetime.start.p0(i64 16, ptr nonnull %1)
  %2 = icmp ult i64 %arg0, 65536
  br i1 %2, label %seh.fault.i.i, label %seh.cont.i.i

seh.cont.i.i:                                     ; preds = %seh.notfound.i.i, %entry
  %3 = inttoptr i64 %arg0 to ptr
  %4 = load i64, ptr %3, align 8, !noalias !53
  %5 = icmp ult i64 %4, 65536
  br i1 %5, label %seh.fault3.i.i, label %seh.cont2.i.i

seh.cont2.i.i:                                    ; preds = %seh.notfound5.i.i, %seh.cont.i.i
  %6 = inttoptr i64 %4 to ptr
  %7 = load i32, ptr %6, align 4, !noalias !53
  %8 = icmp eq i32 %7, -1073741819
  %9 = zext i1 %8 to i64
  br label %sub_1400017f0_native.abi.exit

seh.fault.i.i:                                    ; preds = %entry
  store i64 0, ptr %0, align 8, !noalias !53
  %10 = getelementptr inbounds nuw i8, ptr %0, i64 8
  store i64 %arg0, ptr %10, align 8, !noalias !53
  %11 = ptrtoint ptr %0 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368715257, i32 2, i64 %11) #15, !noalias !53
  %12 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %12, align 8, !noalias !53
  %13 = call i32 @__pkb_seh_search() #15, !noalias !53
  %14 = icmp eq i32 %13, 1
  br i1 %14, label %sub_1400017f0_native.abi.exit, label %seh.notfound.i.i

seh.unhandled.i.i:                                ; preds = %seh.notfound5.i.i, %seh.notfound.i.i
  %.pre-phi.i.i = phi ptr [ %23, %seh.notfound5.i.i ], [ %12, %seh.notfound.i.i ]
  %15 = getelementptr inbounds nuw i8, ptr %.pre-phi.i.i, i64 8
  %16 = load i32, ptr %15, align 4, !noalias !53
  %17 = getelementptr inbounds nuw i8, ptr %.pre-phi.i.i, i64 32
  %18 = load i32, ptr %17, align 4, !noalias !53
  %19 = getelementptr inbounds nuw i8, ptr %.pre-phi.i.i, i64 40
  call win64cc void @RaiseException(i32 %16, i32 1, i32 %18, ptr nonnull %19) #16, !noalias !53
  unreachable

seh.notfound.i.i:                                 ; preds = %seh.fault.i.i
  %20 = icmp slt i32 %13, 0
  br i1 %20, label %seh.cont.i.i, label %seh.unhandled.i.i

seh.fault3.i.i:                                   ; preds = %seh.cont.i.i
  store i64 0, ptr %1, align 8, !noalias !53
  %21 = getelementptr inbounds nuw i8, ptr %1, i64 8
  store i64 %4, ptr %21, align 8, !noalias !53
  %22 = ptrtoint ptr %1 to i64
  call void @__pkb_seh_raise(i32 -1073741819, i32 0, i64 5368715262, i32 2, i64 %22) #15, !noalias !53
  %23 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %23, align 8, !noalias !53
  %24 = call i32 @__pkb_seh_search() #15, !noalias !53
  %25 = icmp eq i32 %24, 1
  br i1 %25, label %sub_1400017f0_native.abi.exit, label %seh.notfound5.i.i

seh.notfound5.i.i:                                ; preds = %seh.fault3.i.i
  %26 = icmp slt i32 %24, 0
  br i1 %26, label %seh.cont2.i.i, label %seh.unhandled.i.i

sub_1400017f0_native.abi.exit:                    ; preds = %seh.cont2.i.i, %seh.fault.i.i, %seh.fault3.i.i
  %state.sroa.196.1.i = phi i64 [ %9, %seh.cont2.i.i ], [ %arg1, %seh.fault.i.i ], [ %4, %seh.fault3.i.i ]
  call void @llvm.lifetime.end.p0(i64 16, ptr nonnull %0)
  call void @llvm.lifetime.end.p0(i64 16, ptr nonnull %1)
  ret i64 %state.sroa.196.1.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001440_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3) #9 {
entry:
  %0 = load i16, ptr @.image.0x140002000, align 2
  %1 = icmp eq i16 %0, 23117
  br i1 %1, label %2, label %9

2:                                                ; preds = %entry
  %3 = load i32, ptr getelementptr inbounds nuw (i8, ptr @.image.0x140002000, i64 60), align 4
  %4 = sext i32 %3 to i64
  %5 = add nsw i64 %4, ptrtoint (ptr @.image.0x140002000 to i64)
  %6 = inttoptr i64 %5 to ptr
  %7 = load i32, ptr %6, align 4
  %8 = icmp eq i32 %7, 17744
  br i1 %8, label %17, label %9

9:                                                ; preds = %27, %22, %17, %2, %entry
  %state.sroa.828.sroa.0.sroa.0.0.i = phi i32 [ %32, %27 ], [ 0, %22 ], [ 0, %17 ], [ 0, %2 ], [ 0, %entry ]
  store i32 %state.sroa.828.sroa.0.sroa.0.0.i, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 44), align 4, !noalias !56
  %__set_app_type.result.i.i = call win64cc i64 @__set_app_type(i64 1, i64 %arg1, i64 %arg2, i64 %arg3) #15
  %EncodePointer.result.i.i = call win64cc i64 @EncodePointer(i64 -1) #15
  store i64 %EncodePointer.result.i.i, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 120), align 8, !noalias !56
  store i64 %EncodePointer.result.i.i, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 128), align 8, !noalias !56
  %10 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 92), align 4, !noalias !56
  store i32 %10, ptr @_fmode, align 4, !noalias !56
  %11 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 88), align 4, !noalias !56
  %12 = zext i32 %11 to i64
  store i32 %11, ptr @_commode, align 4, !noalias !56
  %13 = call win64cc i64 @sub_1400015a0_native(i64 %12)
  %14 = call win64cc i64 @sub_1400016f0_native()
  %15 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 16), align 4, !noalias !56
  %16 = icmp eq i32 %15, 0
  br i1 %16, label %36, label %33

17:                                               ; preds = %2
  %18 = add nsw i64 %4, ptrtoint (ptr getelementptr inbounds nuw (i8, ptr @.image.0x140002000, i64 24) to i64)
  %19 = inttoptr i64 %18 to ptr
  %20 = load i16, ptr %19, align 2
  %21 = icmp eq i16 %20, 523
  br i1 %21, label %22, label %9

22:                                               ; preds = %17
  %23 = add nsw i64 %4, ptrtoint (ptr getelementptr inbounds nuw (i8, ptr @.image.0x140002000, i64 132) to i64)
  %24 = inttoptr i64 %23 to ptr
  %25 = load i32, ptr %24, align 4
  %26 = icmp ugt i32 %25, 14
  br i1 %26, label %27, label %9

27:                                               ; preds = %22
  %28 = add nsw i64 %4, ptrtoint (ptr getelementptr inbounds nuw (i8, ptr @.image.0x140002000, i64 248) to i64)
  %29 = inttoptr i64 %28 to ptr
  %30 = load i32, ptr %29, align 4
  %31 = icmp ne i32 %30, 0
  %32 = zext i1 %31 to i32
  br label %9

33:                                               ; preds = %36, %9
  %34 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 12), align 4, !noalias !56
  %35 = icmp eq i32 %34, -1
  br i1 %35, label %37, label %sub_140001440_native.abi.exit

36:                                               ; preds = %9
  %__setusermatherr.result.i.i = call win64cc i64 @__setusermatherr(i64 ptrtoint (ptr @sub_1400016f0_native to i64)) #15
  br label %33

37:                                               ; preds = %33
  %_configthreadlocale.result.i.i = call win64cc i64 @_configthreadlocale(i64 4294967295) #15
  br label %sub_140001440_native.abi.exit

sub_140001440_native.abi.exit:                    ; preds = %33, %37
  ret i64 0
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400015a0_native(i64 %arg0) #9 {
entry:
  ret i64 %arg0
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400016f0_native() #9 {
entry:
  %0 = call ptr @llvm.launder.invariant.group.p0(ptr inttoptr (i64 1 to ptr))
  %1 = ptrtoint ptr %0 to i64
  %2 = sub i64 %1, 1
  ret i64 %2
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001580_native() #9 {
entry:
  %SetUnhandledExceptionFilter.result.i.i = call win64cc i64 @SetUnhandledExceptionFilter(i64 ptrtoint (ptr @sub_14000153c_native to i64)) #15, !noalias !59
  ret i64 0
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001258_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3) #9 {
entry:
  %0 = call win64cc i64 @sub_140001240_native(i64 ptrtoint (ptr @sub_1400015d8_native to i64), i64 %arg1, i64 %arg2, i64 %arg3)
  %1 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 84), align 4, !noalias !62
  %2 = load i32, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 80), align 4, !noalias !62
  %3 = zext i32 %2 to i64
  store i32 %1, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 68), align 4, !noalias !62
  %__getmainargs.result.i.i = call win64cc i64 @__getmainargs(i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 40) to i64), i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 56) to i64), i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 48) to i64), i64 %3, i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 68) to i64)) #15, !noalias !62
  %4 = trunc i64 %__getmainargs.result.i.i to i32
  store i32 %4, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 64), align 4, !noalias !62
  %5 = icmp sgt i32 %4, -1
  br i1 %5, label %sub_140001258_native.abi.exit, label %6

6:                                                ; preds = %entry
  %_amsg_exit.result.i.i = call win64cc i64 @_amsg_exit(i64 8, i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 56) to i64), i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 48) to i64), i64 %3, i64 ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 68) to i64)) #15, !noalias !62
  br label %sub_140001258_native.abi.exit

sub_140001258_native.abi.exit:                    ; preds = %entry, %6
  %state.sroa.196.0.i = phi i64 [ %__getmainargs.result.i.i, %entry ], [ %_amsg_exit.result.i.i, %6 ]
  ret i64 %state.sroa.196.0.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001598_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4, i64 %arg5, i64 %arg6, i64 %arg7, i64 %arg8, i64 %arg9, i64 %arg10, i64 %arg11, i64 %arg12, i64 %arg13, i64 %arg14, i64 %arg15) #9 {
entry:
  %_amsg_exit.result.i.i = call win64cc i64 @_amsg_exit(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4, i64 %arg5, i64 %arg6, i64 %arg7, i64 %arg8, i64 %arg9, i64 %arg10, i64 %arg11, i64 %arg12, i64 %arg13, i64 %arg14, i64 %arg15) #15, !noalias !65
  ret i64 %_amsg_exit.result.i.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_14000153c_native(i64 %arg0) #9 {
entry:
  %0 = inttoptr i64 %arg0 to ptr
  %1 = load i64, ptr %0, align 8
  %2 = inttoptr i64 %1 to ptr
  %3 = load i32, ptr %2, align 4
  %4 = icmp eq i32 %3, -529697949
  br i1 %4, label %5, label %sub_14000153c_native.abi.exit

5:                                                ; preds = %entry
  %6 = add i64 %1, 24
  %7 = inttoptr i64 %6 to ptr
  %8 = load i32, ptr %7, align 4
  %9 = icmp eq i32 %8, 4
  br i1 %9, label %10, label %sub_14000153c_native.abi.exit

10:                                               ; preds = %5
  %11 = add i64 %1, 32
  %12 = inttoptr i64 %11 to ptr
  %13 = load i32, ptr %12, align 4
  switch i32 %13, label %sub_14000153c_native.abi.exit [
    i32 429065504, label %14
    i32 429065505, label %14
    i32 429065506, label %14
    i32 26820608, label %14
  ]

14:                                               ; preds = %10, %10, %10, %10
  %15 = call win64cc i64 @sub_1400017a8_native(i64 %arg0, i64 0, i64 0, i64 0)
  call void asm sideeffect "int3", ""() #15
  call void @__pkb_missing_block_handler.59() #15
  br label %sub_14000153c_native.abi.exit

sub_14000153c_native.abi.exit:                    ; preds = %entry, %5, %10, %14
  %state.sroa.399.0.i = phi i64 [ %15, %14 ], [ 0, %5 ], [ 0, %entry ], [ 0, %10 ]
  ret i64 %state.sroa.399.0.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400015d8_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4) #9 {
entry:
  br label %0

0:                                                ; preds = %seh.cont1.i.i, %entry
  %state.sroa.4010.0.i = phi i64 [ %arg1, %entry ], [ %state.sroa.4010.1.i, %seh.cont1.i.i ]
  %state.sroa.379.0.i = phi i64 [ %arg0, %entry ], [ %state.sroa.379.1.i, %seh.cont1.i.i ]
  %state.sroa.7917.0.i = phi i64 [ %arg2, %entry ], [ %state.sroa.7917.1.i, %seh.cont1.i.i ]
  %state.sroa.307.0.i = phi i64 [ ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 8192), i64 480) to i64), %entry ], [ %6, %seh.cont1.i.i ]
  %state.sroa.8218.0.i = phi i64 [ %arg3, %entry ], [ %state.sroa.8218.1.i, %seh.cont1.i.i ]
  %state.sroa.256.0.i = phi i64 [ %arg4, %entry ], [ %state.sroa.256.1.i, %seh.cont1.i.i ]
  %1 = icmp ult i64 %state.sroa.307.0.i, ptrtoint (ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 8192), i64 480) to i64)
  br i1 %1, label %2, label %sub_1400015d8_native.abi.exit

2:                                                ; preds = %0
  %3 = inttoptr i64 %state.sroa.307.0.i to ptr
  %4 = load i64, ptr %3, align 8
  %5 = icmp eq i64 %4, 0
  br i1 %5, label %seh.cont1.i.i, label %seh.cont.i.i

seh.cont1.i.i:                                    ; preds = %seh.cont.i.i, %2
  %state.sroa.4010.1.i = phi i64 [ %state.sroa.4010.0.i, %2 ], [ undef, %seh.cont.i.i ]
  %state.sroa.379.1.i = phi i64 [ %state.sroa.379.0.i, %2 ], [ undef, %seh.cont.i.i ]
  %state.sroa.7917.1.i = phi i64 [ %state.sroa.7917.0.i, %2 ], [ undef, %seh.cont.i.i ]
  %state.sroa.8218.1.i = phi i64 [ %state.sroa.8218.0.i, %2 ], [ undef, %seh.cont.i.i ]
  %state.sroa.256.1.i = phi i64 [ 0, %2 ], [ %indirect.result.i.i, %seh.cont.i.i ]
  %6 = add i64 %state.sroa.307.0.i, 8
  br label %0

seh.cont.i.i:                                     ; preds = %2
  %fn.ptr.i.i = inttoptr i64 %4 to ptr
  %7 = ptrtoint ptr %fn.ptr.i.i to i64
  %8 = call ptr @__pkb_translate_code(i64 %7)
  %indirect.result.i.i = call win64cc i64 %8(i64 %state.sroa.379.0.i, i64 %state.sroa.4010.0.i, i64 %state.sroa.7917.0.i, i64 %state.sroa.8218.0.i) #15, !pkb.overdeclared_call !28
  %9 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %10 = load i64, ptr %9, align 8, !noalias !68
  %.not6.i.i = icmp eq i64 %10, 0
  br i1 %.not6.i.i, label %seh.cont1.i.i, label %sub_1400015d8_native.abi.exit

sub_1400015d8_native.abi.exit:                    ; preds = %0, %seh.cont.i.i
  %state.sroa.256.2.i = phi i64 [ %state.sroa.256.0.i, %0 ], [ %indirect.result.i.i, %seh.cont.i.i ]
  ret i64 %state.sroa.256.2.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001130_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4) #10 {
crt.check:
  %0 = load i8, ptr @__pkb_crt_started, align 1
  %1 = icmp eq i8 %0, 0
  br i1 %1, label %crt.first, label %entry

crt.first:                                        ; preds = %crt.check
  store i8 1, ptr @__pkb_crt_started, align 1
  %2 = call win64cc i64 @sub_140001510_native(i64 0, i64 0, i64 0, i64 0)
  ret i64 %2

entry:                                            ; preds = %crt.check
  %3 = load volatile i8, ptr @__pkb_seh_bridge_anchor, align 1, !noalias !71
  %.not.i.i = icmp eq i8 %3, 0
  br i1 %.not.i.i, label %bridge.body.i.i, label %sub_140001130_native.abi.exit

bridge.body.i.i:                                  ; preds = %entry
  %4 = call win64cc i64 @sub_140001240_native(i64 ptrtoint (ptr @sub_140001000_native to i64), i64 %arg1, i64 %arg2, i64 %arg3)
  %5 = call win64cc i64 @sub_140001060_native(i64 5)
  %6 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %7 = load i64, ptr %6, align 8, !noalias !71
  %.not8.i.i = icmp eq i64 %7, 0
  br i1 %.not8.i.i, label %seh.cont1.i.i, label %sub_140001130_native.abi.exit

seh.cont1.i.i:                                    ; preds = %bridge.body.i.i
  %8 = and i64 %5, 4294967295
  %printf.result.i.i = call win64cc i64 @printf(i64 ptrtoint (ptr @.str.0x1400021b8 to i64), i64 %8) #15
  %9 = call win64cc i64 @sub_140001080_native(i64 ptrtoint (ptr @.str.0x1400021a8 to i64))
  %10 = load i32, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), align 4, !noalias !71
  %.not.i = icmp eq i32 %10, 0
  br i1 %.not.i, label %seh.cont3.i.i, label %11

11:                                               ; preds = %seh.cont1.i.i
  %12 = zext i32 %10 to i64
  %13 = call win64cc i64 @sub_140001110_native(i64 %12)
  br label %sub_140001130_native.abi.exit

seh.cont3.i.i:                                    ; preds = %seh.cont1.i.i
  %14 = call win64cc i64 @sub_140001030_native(i64 3)
  %15 = load i64, ptr %6, align 8, !noalias !71
  %.not10.i.i = icmp eq i64 %15, 0
  br i1 %.not10.i.i, label %seh.cont4.i.i, label %sub_140001130_native.abi.exit

seh.cont4.i.i:                                    ; preds = %seh.cont3.i.i
  call void @__pkb_seh_raise(i32 -2147483645, i32 0, i64 5368713594, i32 0, i64 0) #15
  store i64 0, ptr %6, align 8, !noalias !71
  %16 = call i32 @__pkb_seh_search() #15
  %17 = icmp eq i32 %16, 1
  br i1 %17, label %sub_140001130_native.abi.exit, label %seh.notfound.i.i

seh.notfound.i.i:                                 ; preds = %seh.cont4.i.i
  %18 = getelementptr inbounds nuw i8, ptr %6, i64 8
  %19 = load i32, ptr %18, align 4, !noalias !71
  %20 = getelementptr inbounds nuw i8, ptr %6, i64 32
  %21 = load i32, ptr %20, align 4, !noalias !71
  %22 = getelementptr inbounds nuw i8, ptr %6, i64 40
  call win64cc void @RaiseException(i32 %19, i32 1, i32 %21, ptr nonnull %22) #16
  unreachable

sub_140001130_native.abi.exit:                    ; preds = %entry, %bridge.body.i.i, %11, %seh.cont3.i.i, %seh.cont4.i.i
  %merged.phi.i = phi i64 [ 1, %11 ], [ %arg4, %entry ], [ %14, %seh.cont4.i.i ], [ %14, %seh.cont3.i.i ], [ %5, %bridge.body.i.i ]
  ret i64 %merged.phi.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001060_native(i64 %arg0) #10 {
entry:
  %0 = and i64 %arg0, 2147483648
  %1 = icmp eq i64 %0, 0
  br i1 %1, label %2, label %seh.cont.i.i

2:                                                ; preds = %entry
  %3 = mul i64 %arg0, 3
  %4 = and i64 %3, 4294967295
  br label %sub_140001060_native.abi.exit

seh.cont.i.i:                                     ; preds = %entry
  %5 = call win64cc i64 @sub_140001030_native(i64 9)
  %6 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  %7 = load i64, ptr %6, align 8, !noalias !74
  %.not.i.i = icmp eq i64 %7, 0
  br i1 %.not.i.i, label %seh.cont1.i.i, label %sub_140001060_native.abi.exit

seh.cont1.i.i:                                    ; preds = %seh.cont.i.i
  call void @__pkb_seh_raise(i32 -2147483645, i32 0, i64 5368713330, i32 0, i64 0) #15, !noalias !74
  store i64 0, ptr %6, align 8, !noalias !74
  %8 = call i32 @__pkb_seh_search() #15, !noalias !74
  %9 = icmp eq i32 %8, 1
  br i1 %9, label %sub_140001060_native.abi.exit, label %seh.notfound.i.i

seh.notfound.i.i:                                 ; preds = %seh.cont1.i.i
  %10 = getelementptr inbounds nuw i8, ptr %6, i64 8
  %11 = load i32, ptr %10, align 4, !noalias !74
  %12 = getelementptr inbounds nuw i8, ptr %6, i64 32
  %13 = load i32, ptr %12, align 4, !noalias !74
  %14 = getelementptr inbounds nuw i8, ptr %6, i64 40
  call win64cc void @RaiseException(i32 %11, i32 1, i32 %13, ptr nonnull %14) #16, !noalias !74
  unreachable

sub_140001060_native.abi.exit:                    ; preds = %2, %seh.cont.i.i, %seh.cont1.i.i
  %state.sroa.158.0.i = phi i64 [ %4, %2 ], [ %5, %seh.cont1.i.i ], [ %5, %seh.cont.i.i ]
  ret i64 %state.sroa.158.0.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001030_native(i64 %arg0) #10 {
entry:
  %0 = and i64 %arg0, 4294967295
  %printf.result.i.i = call win64cc i64 @printf(i64 ptrtoint (ptr @.str.0x140002170 to i64), i64 %0) #15, !noalias !77
  %__iob_func.result.i.i = call win64cc i64 @__iob_func() #15, !noalias !77
  %1 = add i64 %__iob_func.result.i.i, 48
  %fflush.result.i.i = call win64cc i64 @fflush(i64 %1) #15, !noalias !77
  %exit.result.i.i = call win64cc i64 @exit(i64 %0) #15, !noalias !77
  call void @__pkb_seh_raise(i32 -2147483645, i32 0, i64 5368713311, i32 0, i64 0) #15, !noalias !77
  %2 = call align 16 ptr @llvm.threadlocal.address.p0(ptr align 16 @__pkb_seh_context)
  store i64 0, ptr %2, align 8, !noalias !77
  %3 = call i32 @__pkb_seh_search() #15, !noalias !77
  %4 = icmp eq i32 %3, 1
  br i1 %4, label %sub_140001030_native.abi.exit, label %seh.notfound.i.i

seh.notfound.i.i:                                 ; preds = %entry
  %5 = getelementptr inbounds nuw i8, ptr %2, i64 8
  %6 = load i32, ptr %5, align 4, !noalias !77
  %7 = getelementptr inbounds nuw i8, ptr %2, i64 32
  %8 = load i32, ptr %7, align 4, !noalias !77
  %9 = getelementptr inbounds nuw i8, ptr %2, i64 40
  call win64cc void @RaiseException(i32 %6, i32 1, i32 %8, ptr nonnull %9) #16, !noalias !77
  unreachable

sub_140001030_native.abi.exit:                    ; preds = %entry
  ret i64 %exit.result.i.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001110_native(i64 %arg0) #10 {
entry:
  %0 = call win64cc i64 @sub_1400010f0_native(i64 %arg0)
  %printf.result.i.i = call win64cc i64 @printf(i64 ptrtoint (ptr @.str.0x140002198 to i64)) #15, !noalias !80
  ret i64 %printf.result.i.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400010f0_native(i64 %arg0) #10 {
entry:
  %0 = call win64cc i64 @sub_1400010c0_native(i64 %arg0, i64 0)
  %printf.result.i.i = call win64cc i64 @printf(i64 ptrtoint (ptr @.str.0x140002188 to i64)) #15, !noalias !83
  ret i64 %printf.result.i.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001190_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3) #10 {
entry:
  %native_stack.shrunk.i.shrunk = alloca [32 x i8], align 16
  %0 = load i64, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 128), align 8, !noalias !86
  %DecodePointer.result.i.i = call win64cc i64 @DecodePointer(i64 %0) #15
  %ptr.recover56.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i.shrunk, i64 8
  store i64 %DecodePointer.result.i.i, ptr %ptr.recover56.i, align 8
  %1 = icmp eq i64 %DecodePointer.result.i.i, -1
  br i1 %1, label %10, label %2

2:                                                ; preds = %entry
  %3 = getelementptr i8, ptr %native_stack.shrunk.i.shrunk, i64 -8
  %4 = ptrtoint ptr %3 to i64
  %5 = add i64 %4, 16
  %stack.param.addr12.i.i = add i64 %4, 24
  %ptr.recover58.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i.shrunk, i64 16
  %_lock.result.i.i = call win64cc i64 @_lock(i64 8, i64 %arg1, i64 %arg2, i64 %arg3) #15
  %6 = load i64, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 128), align 8, !noalias !86
  %DecodePointer.result30.i.i = call win64cc i64 @DecodePointer(i64 %6) #15
  store i64 %DecodePointer.result30.i.i, ptr %ptr.recover56.i, align 8
  %7 = load i64, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 120), align 8, !noalias !86
  %DecodePointer.result34.i.i = call win64cc i64 @DecodePointer(i64 %7) #15
  store i64 %DecodePointer.result34.i.i, ptr %ptr.recover58.i, align 8
  %EncodePointer.result.i.i = call win64cc i64 @EncodePointer(i64 %arg0) #15
  %__dllonexit.result.i.i = call win64cc i64 @__dllonexit(i64 %EncodePointer.result.i.i, i64 %5, i64 %stack.param.addr12.i.i, i64 %arg3) #15
  %8 = load i64, ptr %ptr.recover56.i, align 8
  %EncodePointer.result83.i.i = call win64cc i64 @EncodePointer(i64 %8) #15
  store i64 %EncodePointer.result83.i.i, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 128), align 8, !noalias !86
  %9 = load i64, ptr %ptr.recover58.i, align 8
  %EncodePointer.result87.i.i = call win64cc i64 @EncodePointer(i64 %9) #15
  store i64 %EncodePointer.result87.i.i, ptr getelementptr inbounds nuw (i8, ptr getelementptr inbounds (i8, ptr @.image.0x140002000, i64 12288), i64 120), align 8, !noalias !86
  %_unlock.result.i.i = call win64cc i64 @_unlock(i64 8, i64 %5, i64 %stack.param.addr12.i.i, i64 %arg3) #15
  br label %sub_140001190_native.abi.exit

10:                                               ; preds = %entry
  %_onexit.result.i.i = call win64cc i64 @_onexit(i64 %arg0) #15
  br label %sub_140001190_native.abi.exit

sub_140001190_native.abi.exit:                    ; preds = %2, %10
  %state.sroa.196.0.i = phi i64 [ %_onexit.result.i.i, %10 ], [ %__dllonexit.result.i.i, %2 ]
  ret i64 %state.sroa.196.0.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001000_native() #9 {
entry:
  %printf.result.i.i = call win64cc i64 @printf(i64 ptrtoint (ptr @.str.0x140002160 to i64)) #15, !noalias !89
  %__iob_func.result.i.i = call win64cc i64 @__iob_func() #15, !noalias !89
  %0 = add i64 %__iob_func.result.i.i, 48
  %fflush.result.i.i = call win64cc i64 @fflush(i64 %0) #15, !noalias !89
  ret i64 %fflush.result.i.i
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_1400017a8_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3) #10 {
entry:
  %"?terminate@@YAXXZ.result.i.i" = call win64cc i64 @"?terminate@@YAXXZ"(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3) #15, !noalias !92
  ret i64 %"?terminate@@YAXXZ.result.i.i"
}

; Function Attrs: noinline nounwind uwtable
define dso_local win64cc i64 @sub_140001090_native(i64 %arg0) #9 {
entry:
  %0 = and i64 %arg0, 4294967295
  %state.sroa.439.sroa.12.0.extract.shift47.i = and i64 ptrtoint (ptr @.str.0x140002178 to i64), -4294967296
  %state.sroa.439.sroa.0.0.insert.ext.i = zext i32 ptrtoint (ptr @.str.0x140002178 to i32) to i64
  %state.sroa.439.sroa.0.0.insert.insert.i = or disjoint i64 %state.sroa.439.sroa.12.0.extract.shift47.i, %state.sroa.439.sroa.0.0.insert.ext.i
  %printf.result.i.i = call win64cc i64 @printf(i64 %state.sroa.439.sroa.0.0.insert.insert.i, i64 %0) #15
  %__iob_func.result.i.i = call win64cc i64 @__iob_func() #15
  %1 = add i64 %__iob_func.result.i.i, 48
  %fflush.result.i.i = call win64cc i64 @fflush(i64 %1) #15
  %_exit.result.i.i = call win64cc i64 @_exit(i64 0) #15
  call void asm sideeffect "int3", ""() #15
  call void @__pkb_missing_block_handler.59() #15
  ret i64 %_exit.result.i.i
}

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(inaccessiblemem: readwrite)
declare ptr @llvm.launder.invariant.group.p0(ptr) #12

; Function Attrs: noinline norecurse nounwind willreturn uwtable
define internal ptr @__pkb_translate_code(i64 %0) #13 {
entry:
  switch i64 %0, label %other [
    i64 5368713216, label %t
    i64 5368713360, label %t1
    i64 5368713792, label %t2
    i64 5368713816, label %t3
    i64 5368714304, label %t4
    i64 5368714556, label %t5
    i64 5368714624, label %t6
    i64 5368714648, label %t7
    i64 5368714656, label %t8
    i64 5368714712, label %t9
    i64 5368714992, label %t10
    i64 5368715211, label %t11
    i64 5368715248, label %t12
  ]

other:                                            ; preds = %entry
  %1 = inttoptr i64 %0 to ptr
  ret ptr %1

t:                                                ; preds = %entry
  ret ptr @sub_140001000_native

t1:                                               ; preds = %entry
  ret ptr @sub_140001090_native

t2:                                               ; preds = %entry
  ret ptr @sub_140001240_native

t3:                                               ; preds = %entry
  ret ptr @sub_140001258_native

t4:                                               ; preds = %entry
  ret ptr @sub_140001440_native

t5:                                               ; preds = %entry
  ret ptr @sub_14000153c_native

t6:                                               ; preds = %entry
  ret ptr @sub_140001580_native

t7:                                               ; preds = %entry
  ret ptr @sub_140001598_native

t8:                                               ; preds = %entry
  ret ptr @sub_1400015a0_native

t9:                                               ; preds = %entry
  ret ptr @sub_1400015d8_native

t10:                                              ; preds = %entry
  ret ptr @sub_1400016f0_native

t11:                                              ; preds = %entry
  ret ptr @sub_1400017cb_native

t12:                                              ; preds = %entry
  ret ptr @sub_1400017f0_native
}

attributes #0 = { nocallback nofree nosync nounwind willreturn memory(argmem: readwrite) }
attributes #1 = { nocallback nofree nosync nounwind speculatable willreturn memory(none) }
attributes #2 = { nocallback nofree nounwind willreturn memory(argmem: write) }
attributes #3 = { nocallback nofree nounwind willreturn memory(argmem: readwrite) }
attributes #4 = { alwaysinline nosync nounwind willreturn memory(read) uwtable }
attributes #5 = { noinline uwtable "target-cpu"="x86-64-v2" }
attributes #6 = { uwtable "target-cpu"="x86-64-v2" }
attributes #7 = { cold noreturn nounwind memory(inaccessiblemem: write) }
attributes #8 = { cold noinline uwtable "target-cpu"="x86-64-v2" }
attributes #9 = { noinline nounwind uwtable "pkb.address_taken" "pkb.output_root" "pkb.public_entry" }
attributes #10 = { noinline nounwind uwtable "pkb.output_root" "pkb.public_entry" }
attributes #11 = { noinline nounwind uwtable "pkb.address_taken" "pkb.output_root" "pkb.public_entry" "pkb.seh_funclet" }
attributes #12 = { nocallback nofree nosync nounwind speculatable willreturn memory(inaccessiblemem: readwrite) }
attributes #13 = { noinline norecurse nounwind willreturn uwtable }
attributes #14 = { noreturn }
attributes #15 = { nounwind }
attributes #16 = { noreturn nounwind }

!llvm.ident = !{!0, !0, !0, !0, !0, !0, !0, !0}
!llvm.module.flags = !{!1, !2, !3, !4, !5, !6, !7}
!llvm.dbg.cu = !{!8, !10}
!pkb.image_base = !{!11}
!pkb.elided_calls = !{!12}

!0 = !{!"Ubuntu clang version 21.1.8 (++20251221032842+2078da43e25a-1~exp1~20251221153008.77)"}
!1 = !{i32 1, !"wchar_size", i32 4}
!2 = !{i32 7, !"frame-pointer", i32 2}
!3 = !{i32 7, !"Dwarf Version", i32 5}
!4 = !{i32 2, !"Debug Info Version", i32 3}
!5 = !{i32 4, !"pkb.preserve_callgraph", i32 1}
!6 = !{i32 4, !"pkb.target_arch", i32 0}
!7 = !{i32 4, !"pkb.target_os", !"windows"}
!8 = distinct !DICompileUnit(language: DW_LANG_C_plus_plus_14, file: !9, producer: "Ubuntu clang version 21.1.8 (++20251221032842+2078da43e25a-1~exp1~20251221153008.77)", isOptimized: false, runtimeVersion: 0, emissionKind: FullDebug, splitDebugInlining: false, nameTableKind: None)
!9 = !DIFile(filename: "/home/kali/project/tools/pkb_lift/third_party/remill/lib/Arch/X86/Runtime/BasicBlock.cpp", directory: "/home/kali/project/tools/pkb_lift/build/third_party/remill/lib/Arch/X86/Runtime", checksumkind: CSK_MD5, checksum: "ba626b588e279e6a04a7b2465b67942c")
!10 = distinct !DICompileUnit(language: DW_LANG_C_plus_plus_14, file: !9, producer: "Ubuntu clang version 21.1.8 (++20251221032842+2078da43e25a-1~exp1~20251221153008.77)", isOptimized: false, runtimeVersion: 0, emissionKind: FullDebug, splitDebugInlining: false, nameTableKind: None)
!11 = !{i64 5368709120, [1024 x i8] c"MZ\90\00\03\00\00\00\04\00\00\00\FF\FF\00\00\B8\00\00\00\00\00\00\00@\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\E0\00\00\00\0E\1F\BA\0E\00\B4\09\CD!\B8\01L\CD!This program cannot be run in DOS mode.\0D\0D\0A$\00\00\00\00\00\00\00yI\D5`=(\BB3=(\BB3=(\BB34P(3?(\BB3R^'3>(\BB3=(\BA3\1E(\BB3R^\1133(\BB3R^\103>(\BB3R^&3<(\BB3Rich=(\BB3\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00PE\00\00d\86\05\00@\DF\06k\00\00\00\00\00\00\00\00\F0\00\22\00\0B\02\0A\00\00\0A\00\00\00\0E\00\00\00\00\00\00\10\15\00\00\00\10\00\00\00\00\00@\01\00\00\00\00\10\00\00\00\02\00\00\05\00\02\00\00\00\00\00\05\00\02\00\00\00\00\00\00`\00\00\00\04\00\00\00\00\00\00\03\00@\81\00\00\10\00\00\00\00\00\00\10\00\00\00\00\00\00\00\00\10\00\00\00\00\00\00\10\00\00\00\00\00\00\00\00\00\00\10\00\00\00\00\00\00\00\00\00\00\00\84\22\00\00<\00\00\00\00\00\00\00\00\00\00\00\00@\00\00\14\01\00\00\00\00\00\00\00\00\00\00\00P\00\00\10\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00 \00\00(\01\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00.text\00\00\00\12\08\00\00\00\10\00\00\00\0A\00\00\00\04\00\00\00\00\00\00\00\00\00\00\00\00\00\00 \00\00`.rdata\00\00\0A\06\00\00\00 \00\00\00\08\00\00\00\0E\00\00\00\00\00\00\00\00\00\00\00\00\00\00@\00\00@.data\00\00\00\88\00\00\00\000\00\00\00\02\00\00\00\16\00\00\00\00\00\00\00\00\00\00\00\00\00\00@\00\00\C0.pdata\00\00\14\01\00\00\00@\00\00\00\02\00\00\00\18\00\00\00\00\00\00\00\00\00\00\00\00\00\00@\00\00@.reloc\00\00$\00\00\00\00P\00\00\00\02\00\00\00\1A\00\00\00\00\00\00\00\00\00\00\00\00\00\00@\00\00B\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00"}
!12 = !{!"sub_140001030_native", !"sub_140001060_native"}
!13 = !{!"base.helper.semantics"}
!14 = !{!15}
!15 = distinct !{!15, !16, !"sub_140001080: %state"}
!16 = distinct !{!16, !"sub_140001080"}
!17 = !{!18}
!18 = distinct !{!18, !19, !"sub_1400010c0: %state"}
!19 = distinct !{!19, !"sub_1400010c0"}
!20 = !{!21}
!21 = distinct !{!21, !22, !"sub_1400017b0: %state"}
!22 = distinct !{!22, !"sub_1400017b0"}
!23 = !{i64 8}
!24 = !{!25}
!25 = distinct !{!25, !26, !"sub_1400016f4: %state"}
!26 = distinct !{!26, !"sub_1400016f4"}
!27 = !{i64 56}
!28 = !{}
!29 = !{!30}
!30 = distinct !{!30, !31, !"sub_1400012c0: %state"}
!31 = distinct !{!31, !"sub_1400012c0"}
!32 = !{!33}
!33 = distinct !{!33, !34, !"sub_1400016e8: %state"}
!34 = distinct !{!34, !"sub_1400016e8"}
!35 = !{!36}
!36 = distinct !{!36, !37, !"sub_1400016e2: %state"}
!37 = distinct !{!37, !"sub_1400016e2"}
!38 = !{!39}
!39 = distinct !{!39, !40, !"sub_1400016a0: %state"}
!40 = distinct !{!40, !"sub_1400016a0"}
!41 = !{!42}
!42 = distinct !{!42, !43, !"sub_140001620: %state"}
!43 = distinct !{!43, !"sub_140001620"}
!44 = !{!45}
!45 = distinct !{!45, !46, !"sub_140001650: %state"}
!46 = distinct !{!46, !"sub_140001650"}
!47 = !{!48}
!48 = distinct !{!48, !49, !"sub_1400017cb: %state"}
!49 = distinct !{!49, !"sub_1400017cb"}
!50 = !{!51}
!51 = distinct !{!51, !52, !"sub_140001610: %state"}
!52 = distinct !{!52, !"sub_140001610"}
!53 = !{!54}
!54 = distinct !{!54, !55, !"sub_1400017f0: %state"}
!55 = distinct !{!55, !"sub_1400017f0"}
!56 = !{!57}
!57 = distinct !{!57, !58, !"sub_140001440: %state"}
!58 = distinct !{!58, !"sub_140001440"}
!59 = !{!60}
!60 = distinct !{!60, !61, !"sub_140001580: %state"}
!61 = distinct !{!61, !"sub_140001580"}
!62 = !{!63}
!63 = distinct !{!63, !64, !"sub_140001258: %state"}
!64 = distinct !{!64, !"sub_140001258"}
!65 = !{!66}
!66 = distinct !{!66, !67, !"sub_140001598: %state"}
!67 = distinct !{!67, !"sub_140001598"}
!68 = !{!69}
!69 = distinct !{!69, !70, !"sub_1400015d8: %state"}
!70 = distinct !{!70, !"sub_1400015d8"}
!71 = !{!72}
!72 = distinct !{!72, !73, !"sub_140001130: %state"}
!73 = distinct !{!73, !"sub_140001130"}
!74 = !{!75}
!75 = distinct !{!75, !76, !"sub_140001060: %state"}
!76 = distinct !{!76, !"sub_140001060"}
!77 = !{!78}
!78 = distinct !{!78, !79, !"sub_140001030: %state"}
!79 = distinct !{!79, !"sub_140001030"}
!80 = !{!81}
!81 = distinct !{!81, !82, !"sub_140001110: %state"}
!82 = distinct !{!82, !"sub_140001110"}
!83 = !{!84}
!84 = distinct !{!84, !85, !"sub_1400010f0: %state"}
!85 = distinct !{!85, !"sub_1400010f0"}
!86 = !{!87}
!87 = distinct !{!87, !88, !"sub_140001190: %state"}
!88 = distinct !{!88, !"sub_140001190"}
!89 = !{!90}
!90 = distinct !{!90, !91, !"sub_140001000: %state"}
!91 = distinct !{!91, !"sub_140001000"}
!92 = !{!93}
!93 = distinct !{!93, !94, !"sub_1400017a8: %state"}
!94 = distinct !{!94, !"sub_1400017a8"}
