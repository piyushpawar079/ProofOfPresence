import React, { useState, useEffect } from 'react'
import { getContract, formatDate, getTodayTimestamp } from '../utils/blockchain'
import Loading from '../components/Loading'

const TeacherDashboard = ({ account }) => {
  const [loading, setLoading] = useState(true)
  const [classes, setClasses] = useState([])
  const [selectedClass, setSelectedClass] = useState(null)
  const [students, setStudents] = useState([])
  const [showCreateClass, setShowCreateClass] = useState(false)
  const [showEnrollStudent, setShowEnrollStudent] = useState(false)
  const [showMarkAttendance, setShowMarkAttendance] = useState(false)
  const [newClass, setNewClass] = useState({ className: '', subject: '' })
  const [studentAddress, setStudentAddress] = useState('')
  const [attendanceData, setAttendanceData] = useState({})

  useEffect(() => {
    loadTeacherData()
  }, [account])

  const loadTeacherData = async () => {
    try {
      setLoading(true)
      const contract = await getContract()
      const classIds = await contract.getTeacherClasses(account)
      
      const classesData = []
      for (let id of classIds) {
        const classInfo = await contract.getClassDetails(id)
        classesData.push({
          id: id.toString(),
          name: classInfo[0],
          subject: classInfo[1],
          teacher: classInfo[2],
          isActive: classInfo[3]
        })
      }
      
      setClasses(classesData)
    } catch (error) {
      console.error("Error loading teacher data:", error)
    } finally {
      setLoading(false)
    }
  }

  const loadClassStudents = async (classId) => {
    try {
      const contract = await getContract()
      const studentAddresses = await contract.getClassStudents(classId)
      
      const studentsData = []
      for (let addr of studentAddresses) {
        const user = await contract.getUser(addr)
        const attendance = await contract.calculateAttendancePercentage(addr, classId)
        
        studentsData.push({
          address: addr,
          name: user[0],
          email: user[1],
          totalClasses: attendance[0].toString(),
          present: attendance[1].toString(),
          percentage: attendance[2].toString()
        })
      }
      
      setStudents(studentsData)
    } catch (error) {
      console.error("Error loading students:", error)
    }
  }

  const handleCreateClass = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      const contract = await getContract()
      const tx = await contract.createClass(newClass.className, newClass.subject)
      await tx.wait()
      
      alert("Class created successfully!")
      setShowCreateClass(false)
      setNewClass({ className: '', subject: '' })
      await loadTeacherData()
    } catch (error) {
      console.error("Error creating class:", error)
      alert("Error creating class. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleEnrollStudent = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      const contract = await getContract()
      const tx = await contract.enrollStudent(selectedClass.id, studentAddress)
      await tx.wait()
      
      alert("Student enrolled successfully!")
      setShowEnrollStudent(false)
      setStudentAddress('')
      await loadClassStudents(selectedClass.id)
    } catch (error) {
      console.error("Error enrolling student:", error)
      alert("Error enrolling student. Please check the address and try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAttendance = async () => {
    try {
      setLoading(true)
      const contract = await getContract()
      const today = getTodayTimestamp()
      
      for (let student of students) {
        if (attendanceData[student.address] !== undefined) {
          try {
            const tx = await contract.markAttendance(
              selectedClass.id,
              student.address,
              today,
              attendanceData[student.address],
              ""
            )
            await tx.wait()
          } catch (error) {
            console.error(`Error marking attendance for ${student.name}:`, error)
          }
        }
      }
      
      alert("Attendance marked successfully!")
      setShowMarkAttendance(false)
      setAttendanceData({})
      await loadClassStudents(selectedClass.id)
    } catch (error) {
      console.error("Error marking attendance:", error)
      alert("Error marking attendance. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleClassSelect = async (classData) => {
    setSelectedClass(classData)
    await loadClassStudents(classData.id)
  }

  if (loading) {
    return <Loading message="Loading dashboard..." />
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Teacher Dashboard</h1>
          <p className="text-gray-600">Manage your classes and track student attendance</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <button
            onClick={() => setShowCreateClass(true)}
            className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 transition"
          >
            + Create New Class
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          {classes.map((classData) => (
            <div
              key={classData.id}
              onClick={() => handleClassSelect(classData)}
              className={`bg-white rounded-lg shadow-lg p-6 cursor-pointer transform transition hover:scale-105 ${
                selectedClass?.id === classData.id ? 'ring-4 ring-indigo-500' : ''
              }`}
            >
              <h3 className="text-xl font-bold text-gray-900 mb-2">{classData.name}</h3>
              <p className="text-gray-600 mb-4">{classData.subject}</p>
              <div className="flex items-center text-sm text-gray-500">
                <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <span>{students.length} students</span>
              </div>
            </div>
          ))}
        </div>

        {selectedClass && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                {selectedClass.name} - {selectedClass.subject}
              </h2>
              <div className="space-x-4">
                <button
                  onClick={() => setShowEnrollStudent(true)}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
                >
                  + Enroll Student
                </button>
                <button
                  onClick={() => setShowMarkAttendance(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                >
                  Mark Attendance
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Attendance</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {students.map((student) => (
                    <tr key={student.address}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {student.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {student.email}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {student.address.substring(0, 6)}...{student.address.substring(38)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="text-sm font-medium text-gray-900">
                            {student.percentage}%
                          </div>
                          <div className="ml-4 text-sm text-gray-500">
                            ({student.present}/{student.totalClasses})
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {showCreateClass && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg p-8 max-w-md w-full">
              <h2 className="text-2xl font-bold mb-4">Create New Class</h2>
              <form onSubmit={handleCreateClass}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Class Name</label>
                  <input
                    type="text"
                    required
                    value={newClass.className}
                    onChange={(e) => setNewClass({...newClass, className: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="e.g., Computer Science 101"
                  />
                </div>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Subject</label>
                  <input
                    type="text"
                    required
                    value={newClass.subject}
                    onChange={(e) => setNewClass({...newClass, subject: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="e.g., Data Structures"
                  />
                </div>
                <div className="flex space-x-4">
                  <button
                    type="submit"
                    className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition"
                  >
                    Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateClass(false)}
                    className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showEnrollStudent && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg p-8 max-w-md w-full">
              <h2 className="text-2xl font-bold mb-4">Enroll Student</h2>
              <form onSubmit={handleEnrollStudent}>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Student Wallet Address
                  </label>
                  <input
                    type="text"
                    required
                    value={studentAddress}
                    onChange={(e) => setStudentAddress(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="0x..."
                  />
                </div>
                <div className="flex space-x-4">
                  <button
                    type="submit"
                    className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition"
                  >
                    Enroll
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEnrollStudent(false)}
                    className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showMarkAttendance && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg p-8 max-w-2xl w-full max-h-screen overflow-y-auto">
              <h2 className="text-2xl font-bold mb-4">Mark Attendance for Today</h2>
              <div className="space-y-4 mb-6">
                {students.map((student) => (
                  <div key={student.address} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{student.name}</p>
                      <p className="text-sm text-gray-500">{student.email}</p>
                    </div>
                    <div className="flex space-x-4">
                      <button
                        onClick={() => setAttendanceData({...attendanceData, [student.address]: true})}
                        className={`px-4 py-2 rounded-lg transition ${
                          attendanceData[student.address] === true
                            ? 'bg-green-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Present
                      </button>
                      <button
                        onClick={() => setAttendanceData({...attendanceData, [student.address]: false})}
                        className={`px-4 py-2 rounded-lg transition ${
                          attendanceData[student.address] === false
                            ? 'bg-red-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Absent
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex space-x-4">
                <button
                  onClick={handleMarkAttendance}
                  className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
                >
                  Submit Attendance
                </button>
                <button
                  onClick={() => {
                    setShowMarkAttendance(false)
                    setAttendanceData({})
                  }}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default TeacherDashboard