; ModuleID = '/home/kali/project/tools/pkb_lift/build/third_party/remill/lib/Arch/X86/Runtime/amd64_avx.bc'
source_filename = "llvm-link"
target datalayout = "e-m:w-i64:64-f80:128-n8:16:32:64-S128"
target triple = "x86_64-unknown-windows-msvc-coff"

@llvm.global_ctors = appending global [0 x { i32, ptr, ptr }] zeroinitializer
@.data.0x140004000 = internal global [16 x i8] c"\02\00\00\00\00\00\00\00\00\00\00\00\00\00\00\00", align 16, !pkb.pe_section !0, !pkb.pe_section_slice !1
@.data.0x140004110 = internal global [32 x i8] zeroinitializer, align 16, !pkb.pe_section !2, !pkb.pe_section_slice !3
@.str.0x140003220 = private unnamed_addr constant [10 x i8] c"six %lld\0A\00"
@.str.0x140003230 = private unnamed_addr constant [13 x i8] c"twelve %.2f\0A\00"
@.str.0x140003240 = private unnamed_addr constant [13 x i8] c"twenty %lld\0A\00"
@.str.0x140003250 = private unnamed_addr constant [14 x i8] c"pointer %.2f\0A\00"

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(none)
declare !remill.function.type !14 double @llvm.trunc.f64(double) #0

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(none)
declare !remill.function.type !14 float @llvm.trunc.f32(float) #0

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(none)
declare !remill.function.type !14 double @llvm.fabs.f64(double) #0

declare dllimport win64cc void @__acrt_iob_func()

declare dllimport win64cc void @__stdio_common_vfprintf()

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_140001010_native() #1 {
entry:
  %0 = load i32, ptr @.data.0x140004000, align 4, !noalias !15
  %1 = sub i32 0, %0
  %state.sroa.8847.sroa.0.0.insert.ext.i = zext i32 %0 to i64
  %state.sroa.336107.sroa.0.0.insert.ext.i = zext i32 %1 to i64
  %2 = call win64cc i64 @sub_140001240_native(i64 %state.sroa.8847.sroa.0.0.insert.ext.i, i64 1000000000000, double 2.500000e+00, i64 %state.sroa.336107.sroa.0.0.insert.ext.i, i64 -2604246224798220288, i64 7)
  %state.sroa.8847.sroa.28.0.extract.shift361.i = and i64 ptrtoint (ptr @.str.0x140003220 to i64), -4294967296
  %state.sroa.8847.sroa.0.0.insert.ext338.i = zext i32 ptrtoint (ptr @.str.0x140003220 to i32) to i64
  %state.sroa.8847.sroa.0.0.insert.insert340.i = or disjoint i64 %state.sroa.8847.sroa.28.0.extract.shift361.i, %state.sroa.8847.sroa.0.0.insert.ext338.i
  %state.sroa.7139.sroa.0.0.insert.insert431.i = sext i32 %0 to i64
  %3 = call win64cc i64 @sub_1400011e0_native(i64 %state.sroa.8847.sroa.0.0.insert.insert340.i, i64 %2, i64 poison, i64 poison)
  %4 = add i32 %0, 4
  %5 = add i32 %0, 5
  %6 = add i32 %0, 3
  %state.sroa.336107.sroa.0.0.extract.trunc112.i = add i32 %0, 2
  %7 = add i32 %0, 1
  %8 = zext i32 %7 to i64
  %native_stack.sroa.9570.sroa.0.0.insert.ext786.i = zext i32 %state.sroa.336107.sroa.0.0.extract.trunc112.i to i64
  %native_stack.sroa.9570.sroa.0.0.insert.insert788.i = or disjoint i64 %native_stack.sroa.9570.sroa.0.0.insert.ext786.i, -2604246225859379200
  %native_stack.sroa.28.sroa.0.0.insert.ext736.i = zext i32 %6 to i64
  %native_stack.sroa.28.sroa.0.0.insert.insert738.i = or disjoint i64 %native_stack.sroa.28.sroa.0.0.insert.ext736.i, -2604246225859379200
  %native_stack.sroa.44.sroa.0.0.insert.ext686.i = zext i32 %4 to i64
  %native_stack.sroa.44.sroa.0.0.insert.insert688.i = or disjoint i64 %native_stack.sroa.44.sroa.0.0.insert.ext686.i, -2604246225859379200
  %native_stack.sroa.61.sroa.0.0.insert.ext629.i = zext i32 %5 to i64
  %native_stack.sroa.61.sroa.0.0.insert.insert631.i = or disjoint i64 %native_stack.sroa.61.sroa.0.0.insert.ext629.i, -2604246225859379200
  %9 = call win64cc <2 x i64> @sub_140001280_native(i64 %state.sroa.8847.sroa.0.0.insert.ext.i, double 1.500000e+00, i64 %8, double 2.500000e+00, i64 %native_stack.sroa.9570.sroa.0.0.insert.insert788.i, i64 4615063718147915776, i64 %native_stack.sroa.28.sroa.0.0.insert.insert738.i, i64 4616752568008179712, i64 %native_stack.sroa.44.sroa.0.0.insert.insert688.i, i64 4617878467915022336, i64 %native_stack.sroa.61.sroa.0.0.insert.insert631.i, i64 4619004367821864960)
  %state.sroa.1.16.vec.extract7.extract.i = extractelement <2 x i64> %9, i64 0
  %state.sroa.8847.sroa.28.0.extract.shift367.i = and i64 ptrtoint (ptr @.str.0x140003230 to i64), -4294967296
  %state.sroa.8847.sroa.0.0.insert.ext344.i = zext i32 ptrtoint (ptr @.str.0x140003230 to i32) to i64
  %state.sroa.8847.sroa.0.0.insert.insert346.i = or disjoint i64 %state.sroa.8847.sroa.28.0.extract.shift367.i, %state.sroa.8847.sroa.0.0.insert.ext344.i
  %10 = call win64cc i64 @sub_1400011e0_native(i64 %state.sroa.8847.sroa.0.0.insert.insert346.i, i64 %state.sroa.1.16.vec.extract7.extract.i, i64 poison, i64 poison)
  %11 = mul i32 %0, 19
  %12 = sext i32 %11 to i64
  %13 = call win64cc i64 @sub_140001340_native(i64 %state.sroa.7139.sroa.0.0.insert.insert431.i, i64 1, i64 2, i64 3, i64 4, i64 5, i64 6, i64 7, i64 8, i64 9, i64 10, i64 11, i64 12, i64 13, i64 14, i64 15, i64 16, i64 17, i64 18, i64 %12)
  %state.sroa.8847.sroa.28.0.extract.shift371.i = and i64 ptrtoint (ptr @.str.0x140003240 to i64), -4294967296
  %state.sroa.8847.sroa.0.0.insert.ext350.i = zext i32 ptrtoint (ptr @.str.0x140003240 to i32) to i64
  %state.sroa.8847.sroa.0.0.insert.insert352.i = or disjoint i64 %state.sroa.8847.sroa.28.0.extract.shift371.i, %state.sroa.8847.sroa.0.0.insert.ext350.i
  %14 = call win64cc i64 @sub_1400011e0_native(i64 %state.sroa.8847.sroa.0.0.insert.insert352.i, i64 %13, i64 poison, i64 poison)
  %15 = call win64cc <2 x i64> @sub_140001400_native(i64 ptrtoint (ptr @sub_140001280_native to i64), i64 %state.sroa.8847.sroa.0.0.insert.ext.i, i64 %state.sroa.7139.sroa.0.0.insert.insert431.i)
  %state.sroa.1.16.vec.extract9.extract.i = extractelement <2 x i64> %15, i64 0
  %state.sroa.8847.sroa.28.0.extract.shift373.i = and i64 ptrtoint (ptr @.str.0x140003250 to i64), -4294967296
  %state.sroa.8847.sroa.0.0.insert.ext356.i = zext i32 ptrtoint (ptr @.str.0x140003250 to i32) to i64
  %state.sroa.8847.sroa.0.0.insert.insert358.i = or disjoint i64 %state.sroa.8847.sroa.28.0.extract.shift373.i, %state.sroa.8847.sroa.0.0.insert.ext356.i
  %16 = call win64cc i64 @sub_1400011e0_native(i64 %state.sroa.8847.sroa.0.0.insert.insert358.i, i64 %state.sroa.1.16.vec.extract9.extract.i, i64 poison, i64 poison)
  ret i64 0
}

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_140001240_native(i64 %arg0, i64 %arg1, double %arg2, i64 %arg3, i64 %arg4, i64 %arg5) #1 {
entry:
  %state.sroa.1.i = alloca [12 x i8], align 8
  %native_stack.sroa.1.sroa.0.0.extract.trunc.i = trunc i64 %arg4 to i32
  store i32 %native_stack.sroa.1.sroa.0.0.extract.trunc.i, ptr %state.sroa.1.i, align 8, !tbaa !18, !alias.scope !22
  %state.sroa.1.4.sroa_idx32.i = getelementptr inbounds nuw i8, ptr %state.sroa.1.i, i64 4
  store <2 x float> zeroinitializer, ptr %state.sroa.1.4.sroa_idx32.i, align 4, !tbaa !18, !alias.scope !22
  %state.sroa.1.0.state.sroa.1.0.state.sroa.1.0.state.sroa.1.0.state.sroa.1.16..i = load <2 x float>, ptr %state.sroa.1.i, align 8, !alias.scope !22
  %0 = extractelement <2 x float> %state.sroa.1.0.state.sroa.1.0.state.sroa.1.0.state.sroa.1.0.state.sroa.1.16..i, i64 0
  %1 = fmul float %0, 1.000000e+02
  store float %1, ptr %state.sroa.1.i, align 8, !tbaa !18, !alias.scope !22
  %2 = extractelement <2 x float> %state.sroa.1.0.state.sroa.1.0.state.sroa.1.0.state.sroa.1.0.state.sroa.1.16..i, i64 1
  store float %2, ptr %state.sroa.1.4.sroa_idx32.i, align 4, !tbaa !18, !alias.scope !22
  %sext.i = shl i64 %arg0, 32
  %3 = ashr exact i64 %sext.i, 32
  %4 = fmul double %arg2, -1.000000e+01
  %5 = add i64 %arg1, %3
  %state.sroa.1.0.state.sroa.1.0.state.sroa.1.0.state.sroa.1.0.state.sroa.1.16.2.i = load <2 x float>, ptr %state.sroa.1.i, align 8, !alias.scope !22
  %6 = extractelement <2 x float> %state.sroa.1.0.state.sroa.1.0.state.sroa.1.0.state.sroa.1.0.state.sroa.1.16.2.i, i64 0
  %7 = call float @llvm.fabs.f32(float %6)
  %8 = fcmp olt float %7, 0x4160000000000000
  %9 = fptosi float %6 to i32
  %10 = sitofp i32 %9 to float
  %11 = call float @llvm.copysign.f32(float %10, float %6)
  %12 = select i1 %8, float %11, float %6
  %13 = fptosi float %12 to i64
  %14 = call double @llvm.fabs.f64(double %4)
  %15 = fcmp olt double %14, 0x4330000000000000
  %16 = fptosi double %4 to i64
  %17 = sitofp i64 %16 to double
  %18 = call double @llvm.copysign.f64(double %17, double %4)
  %19 = select i1 %15, double %18, double %4
  %20 = call noundef double @llvm.fabs.f64(double %19)
  %21 = fcmp ogt double %20, 0x43E0000000000000
  %22 = fptosi double %19 to i64
  %23 = select i1 %21, i64 -9223372036854775808, i64 %22
  %24 = sub i64 %13, %23
  %sext27.i = shl i64 %arg3, 32
  %25 = ashr exact i64 %sext27.i, 32
  %26 = add i64 %24, %5
  %27 = add i64 %26, %25
  %28 = add i64 %arg5, %27
  ret i64 %28
}

; Function Attrs: noinline nounwind
define dso_local win64cc <2 x i64> @sub_140001280_native(i64 %arg0, double %arg1, i64 %arg2, double %arg3, i64 %arg4, i64 %arg5, i64 %arg6, i64 %arg7, i64 %arg8, i64 %arg9, i64 %arg10, i64 %arg11) #2 {
entry:
  %state.sroa.5572.sroa.0.0.extract.trunc.i = trunc i64 %arg0 to i32
  %native_stack.sroa.1.sroa.0.0.extract.trunc.i = trunc i64 %arg4 to i32
  %native_stack.sroa.5.sroa.0.0.extract.trunc.i = trunc i64 %arg6 to i32
  %native_stack.sroa.9.sroa.0.0.extract.trunc.i = trunc i64 %arg8 to i32
  %native_stack.sroa.13.sroa.0.0.extract.trunc.i = trunc i64 %arg10 to i32
  %0 = fmul double %arg3, 4.000000e+00
  %1 = bitcast double %arg1 to <2 x float>
  %2 = shufflevector <2 x float> %1, <2 x float> poison, <4 x i32> <i32 0, i32 1, i32 poison, i32 poison>
  %3 = bitcast i64 %arg5 to double
  %bc2.i.i = bitcast <4 x float> %2 to <2 x double>
  %4 = extractelement <2 x double> %bc2.i.i, i64 0
  %5 = fadd double %4, %4
  %6 = fmul double %3, 6.000000e+00
  %7 = sitofp i32 %state.sroa.5572.sroa.0.0.extract.trunc.i to double
  %8 = fadd double %5, %7
  %9 = trunc i64 %arg2 to i32
  %10 = mul i32 %9, 3
  %11 = sitofp i32 %10 to double
  %12 = mul i32 %native_stack.sroa.1.sroa.0.0.extract.trunc.i, 5
  %13 = mul i32 %native_stack.sroa.5.sroa.0.0.extract.trunc.i, 7
  %14 = fadd double %8, %11
  %15 = sitofp i32 %12 to double
  %16 = fadd double %14, %0
  %17 = fadd double %16, %15
  %18 = sitofp i32 %13 to double
  %19 = fadd double %17, %6
  %20 = bitcast i64 %arg7 to double
  %21 = fmul double %20, 8.000000e+00
  %22 = mul i32 %native_stack.sroa.9.sroa.0.0.extract.trunc.i, 9
  %23 = mul i32 %native_stack.sroa.13.sroa.0.0.extract.trunc.i, 11
  %24 = fadd double %19, %18
  %25 = sitofp i32 %22 to double
  %26 = fadd double %24, %21
  %27 = bitcast i64 %arg9 to double
  %28 = fmul double %27, 1.000000e+01
  %29 = fadd double %26, %25
  %30 = sitofp i32 %23 to double
  %31 = fadd double %29, %28
  %32 = fadd double %31, %30
  %33 = bitcast i64 %arg11 to double
  %34 = fmul double %33, 1.200000e+01
  %35 = fadd double %34, %32
  %36 = bitcast double %35 to <2 x i32>
  %state.sroa.1.16.vec.expand19.i = shufflevector <2 x i32> %36, <2 x i32> poison, <4 x i32> <i32 0, i32 1, i32 poison, i32 poison>
  %state.sroa.1.24.vecblend.i = shufflevector <4 x i32> %state.sroa.1.16.vec.expand19.i, <4 x i32> <i32 poison, i32 poison, i32 0, i32 0>, <4 x i32> <i32 0, i32 1, i32 6, i32 7>
  %37 = bitcast <4 x i32> %state.sroa.1.24.vecblend.i to <2 x i64>
  ret <2 x i64> %37
}

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_140001340_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3, i64 %arg4, i64 %arg5, i64 %arg6, i64 %arg7, i64 %arg8, i64 %arg9, i64 %arg10, i64 %arg11, i64 %arg12, i64 %arg13, i64 %arg14, i64 %arg15, i64 %arg16, i64 %arg17, i64 %arg18, i64 %arg19) #1 {
entry:
  %0 = add i64 %arg11, %arg17
  %1 = add i64 %arg17, %arg14
  %2 = shl i64 %1, 1
  %3 = add i64 %2, %0
  %4 = mul i64 %3, 3
  %5 = shl i64 %arg16, 2
  %6 = shl i64 %arg12, 1
  %7 = add i64 %5, %6
  %8 = add i64 %arg10, %7
  %9 = shl i64 %8, 1
  %10 = add i64 %4, %9
  %11 = shl i64 %arg18, 1
  %12 = add i64 %arg13, %11
  %13 = mul i64 %12, 5
  %14 = add i64 %13, %10
  %15 = mul i64 %arg15, 7
  %16 = add i64 %14, %15
  %17 = mul i64 %arg19, 11
  %18 = add i64 %16, %17
  %19 = add i64 %arg1, %arg3
  %20 = add i64 %19, %arg5
  %21 = add i64 %20, %arg7
  %22 = add i64 %21, %arg9
  %23 = sub i64 %18, %22
  %24 = add i64 %arg0, %23
  %25 = add i64 %arg2, %24
  %26 = add i64 %arg4, %25
  %27 = add i64 %arg6, %26
  %28 = add i64 %arg8, %27
  ret i64 %28
}

; Function Attrs: noinline nounwind
define dso_local win64cc <2 x i64> @sub_140001400_native(i64 %arg0, i64 %arg1, i64 %arg2) #1 {
entry:
  %0 = add i64 %arg1, 1
  %1 = and i64 %0, 4294967295
  %2 = add i64 %arg1, 5
  %3 = and i64 %arg1, 4294967295
  %4 = add i64 %arg1, 4
  %5 = add i64 %arg1, 3
  %6 = add i64 %arg1, 2
  %fn.ptr.i.i = inttoptr i64 %arg0 to ptr
  %native_stack.sroa.298.sroa.0.0.insert.ext.i = and i64 %6, 4294967295
  %native_stack.sroa.298.sroa.0.0.insert.insert.i = or disjoint i64 %native_stack.sroa.298.sroa.0.0.insert.ext.i, -2604246225859379200
  %native_stack.sroa.6.sroa.0.0.insert.ext.i = and i64 %5, 4294967295
  %native_stack.sroa.6.sroa.0.0.insert.insert.i = or disjoint i64 %native_stack.sroa.6.sroa.0.0.insert.ext.i, -2604246225859379200
  %native_stack.sroa.10.sroa.0.0.insert.ext.i = and i64 %4, 4294967295
  %native_stack.sroa.10.sroa.0.0.insert.insert.i = or disjoint i64 %native_stack.sroa.10.sroa.0.0.insert.ext.i, -2604246225859379200
  %native_stack.sroa.14.sroa.0.0.insert.ext.i = and i64 %2, 4294967295
  %native_stack.sroa.14.sroa.0.0.insert.insert.i = or disjoint i64 %native_stack.sroa.14.sroa.0.0.insert.ext.i, -2604246225859379200
  %7 = ptrtoint ptr %fn.ptr.i.i to i64
  %8 = call ptr @__pkb_translate_code(i64 %7)
  %indirect.result.i.i = call win64cc double (...) %8(i64 %3, double 5.000000e-01, i64 %1, double 1.500000e+00, i64 %native_stack.sroa.298.sroa.0.0.insert.insert.i, i64 4612811918334230528, i64 %native_stack.sroa.6.sroa.0.0.insert.insert.i, i64 4615063718147915776, i64 %native_stack.sroa.10.sroa.0.0.insert.insert.i, i64 4616752568008179712, i64 %native_stack.sroa.14.sroa.0.0.insert.insert.i, i64 4617878467915022336, i64 %arg2) #5, !pkb.overdeclared_call !25
  %indirect.result.bits.i.i = bitcast double %indirect.result.i.i to i64
  %state.sroa.1.16.vec.insert18.i = insertelement <2 x i64> <i64 poison, i64 0>, i64 %indirect.result.bits.i.i, i64 0
  ret <2 x i64> %state.sroa.1.16.vec.insert18.i
}

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_140001000_native() #1 {
entry:
  %0 = call ptr @llvm.launder.invariant.group.p0(ptr getelementptr inbounds nuw (i8, ptr @.data.0x140004110, i64 8))
  %1 = ptrtoint ptr %0 to i64
  ret i64 %1
}

; Function Attrs: noinline nounwind
define dso_local win64cc i64 @sub_1400011e0_native(i64 %arg0, i64 %arg1, i64 %arg2, i64 %arg3) #1 {
entry:
  %native_stack.shrunk.i.shrunk = alloca [80 x i8], align 16, !pkb.native_stack.entry_sp !26
  %0 = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i.shrunk, i64 40
  %1 = ptrtoint ptr %0 to i64
  %2 = add i64 %1, 16
  %ptr.recover95.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i.shrunk, i64 56
  store i64 %arg1, ptr %ptr.recover95.i, align 8
  %ptr.recover96.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i.shrunk, i64 64
  store i64 %arg2, ptr %ptr.recover96.i, align 8
  %ptr.recover97.i = getelementptr inbounds nuw i8, ptr %native_stack.shrunk.i.shrunk, i64 72
  store i64 %arg3, ptr %ptr.recover97.i, align 8
  %__acrt_iob_func.result.i.i = call win64cc i64 @__acrt_iob_func(i64 1) #5
  %3 = call win64cc i64 @sub_140001000_native()
  store i64 %2, ptr %native_stack.shrunk.i.shrunk, align 8
  %4 = inttoptr i64 %3 to ptr
  %5 = load i64, ptr %4, align 8
  %__stdio_common_vfprintf.result.i.i = call win64cc i64 @__stdio_common_vfprintf(i64 %5, i64 %__acrt_iob_func.result.i.i, i64 %arg0, i64 0, i64 %2) #5
  ret i64 %__stdio_common_vfprintf.result.i.i
}

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(inaccessiblemem: readwrite)
declare ptr @llvm.launder.invariant.group.p0(ptr) #3

; Function Attrs: noinline norecurse nounwind willreturn
define internal ptr @__pkb_translate_code(i64 %0) #4 {
entry:
  switch i64 %0, label %other [
    i64 5368713856, label %t
  ]

other:                                            ; preds = %entry
  %1 = inttoptr i64 %0 to ptr
  ret ptr %1

t:                                                ; preds = %entry
  ret ptr @sub_140001280_native
}

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(none)
declare float @llvm.fabs.f32(float) #0

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(none)
declare float @llvm.copysign.f32(float, float) #0

; Function Attrs: nocallback nofree nosync nounwind speculatable willreturn memory(none)
declare double @llvm.copysign.f64(double, double) #0

attributes #0 = { nocallback nofree nosync nounwind speculatable willreturn memory(none) }
attributes #1 = { noinline nounwind "pkb.output_root" "pkb.public_entry" }
attributes #2 = { noinline nounwind "pkb.address_taken" "pkb.output_root" "pkb.public_entry" }
attributes #3 = { nocallback nofree nosync nounwind speculatable willreturn memory(inaccessiblemem: readwrite) }
attributes #4 = { noinline norecurse nounwind willreturn }
attributes #5 = { nounwind }

!llvm.ident = !{!4, !4, !4, !4}
!llvm.module.flags = !{!5, !6, !7, !8, !9, !10, !11}
!llvm.dbg.cu = !{!12}

!0 = !{!".data", i64 5368725504}
!1 = !{i64 5368725504, i64 0, i64 16}
!2 = !{!".data", i64 5368725776}
!3 = !{i64 5368725504, i64 272, i64 304}
!4 = !{!"Ubuntu clang version 21.1.8 (++20251221032842+2078da43e25a-1~exp1~20251221153008.77)"}
!5 = !{i32 1, !"wchar_size", i32 4}
!6 = !{i32 7, !"frame-pointer", i32 2}
!7 = !{i32 7, !"Dwarf Version", i32 5}
!8 = !{i32 2, !"Debug Info Version", i32 3}
!9 = !{i32 4, !"pkb.preserve_callgraph", i32 1}
!10 = !{i32 4, !"pkb.target_arch", i32 0}
!11 = !{i32 4, !"pkb.target_os", !"windows"}
!12 = distinct !DICompileUnit(language: DW_LANG_C_plus_plus_14, file: !13, producer: "Ubuntu clang version 21.1.8 (++20251221032842+2078da43e25a-1~exp1~20251221153008.77)", isOptimized: false, runtimeVersion: 0, emissionKind: FullDebug, splitDebugInlining: false, nameTableKind: None)
!13 = !DIFile(filename: "/home/kali/project/tools/pkb_lift/third_party/remill/lib/Arch/X86/Runtime/BasicBlock.cpp", directory: "/home/kali/project/tools/pkb_lift/build/third_party/remill/lib/Arch/X86/Runtime", checksumkind: CSK_MD5, checksum: "ba626b588e279e6a04a7b2465b67942c")
!14 = !{!"base.helper.semantics"}
!15 = !{!16}
!16 = distinct !{!16, !17, !"sub_140001010: %state"}
!17 = distinct !{!17, !"sub_140001010"}
!18 = !{!19, !19, i64 0}
!19 = !{!"float", !20, i64 0}
!20 = !{!"omnipotent char", !21, i64 0}
!21 = !{!"Simple C++ TBAA"}
!22 = !{!23}
!23 = distinct !{!23, !24, !"sub_140001240: %state"}
!24 = distinct !{!24, !"sub_140001240"}
!25 = !{}
!26 = !{i64 40}
