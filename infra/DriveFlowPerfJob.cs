using System;
using System.ComponentModel;
using System.Diagnostics;
using System.Runtime.InteropServices;

// PowerShell helper for an isolated, bounded process tree. The handle lives until the child exits.
public static class DriveFlowPerfJob {
    [StructLayout(LayoutKind.Sequential)]
    private struct Limits {
        public long ProcessTime,JobTime;
        public uint Flags;
        public UIntPtr MinWorkingSet,MaxWorkingSet;
        public uint ActiveProcesses;
        public UIntPtr Affinity;
        public uint Priority,Scheduling;
        public ulong ReadOps,WriteOps,OtherOps,ReadBytes,WriteBytes,OtherBytes;
        public UIntPtr ProcessMemory,JobMemory,PeakProcess,PeakJob;
    }
    [DllImport("kernel32.dll",SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr attr,string name);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool SetInformationJobObject(IntPtr job,int type, ref Limits limits,int size);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool AssignProcessToJobObject(IntPtr job,IntPtr process);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool IsProcessInJob(IntPtr process,IntPtr job,out bool answer);
    public static IntPtr Start() {
        IntPtr j=CreateJobObject(IntPtr.Zero,null);
        if(j==IntPtr.Zero)throw new Win32Exception();
        // JOB_OBJECT_LIMIT_JOB_MEMORY | JOB_OBJECT_LIMIT_AFFINITY
        var limits=new Limits {Flags=0x210, Affinity=new UIntPtr(15u), JobMemory=new UIntPtr(8589934592UL)};
        if(!SetInformationJobObject(j,9,ref limits,Marshal.SizeOf(limits))) throw new Win32Exception();
        if(!AssignProcessToJobObject(j,Process.GetCurrentProcess().Handle)) throw new Win32Exception();
        return j;
    }
    public static void CheckMember(IntPtr job,int pid) {
        using (var proc=Process.GetProcessById(pid)) {
            bool member;
            if(!IsProcessInJob(proc.Handle,job,out member)) throw new Win32Exception();
            if(!member || proc.ProcessorAffinity.ToInt64()!=15) throw new InvalidOperationException("Incorrect job or CPU affinity");
            Console.WriteLine("{0} PID {1} in shared 8 GiB job, mask 0xF",proc.ProcessName,pid);
        }
    }
}
