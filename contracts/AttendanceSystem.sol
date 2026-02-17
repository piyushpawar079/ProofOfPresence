// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract AttendanceSystem {
    
    // Enums
    enum UserRole { None, Teacher, Student }
    
    // Structs
    struct User {
        string name;
        string email;
        UserRole role;
        bool isRegistered;
    }
    
    struct Class {
        string className;
        string subject;
        address teacher;
        bool isActive;
    }
    
    struct AttendanceRecord {
        uint256 classId;
        uint256 date;
        bool isPresent;
        string remarks;
    }
    
    // State variables
    address public admin;
    uint256 public classCounter;
    
    // Mappings
    mapping(address => User) public users;
    mapping(uint256 => Class) public classes;
    mapping(uint256 => address[]) public classStudents;
    mapping(address => uint256[]) public studentClasses;
    mapping(address => uint256[]) public teacherClasses;
    mapping(bytes32 => AttendanceRecord) public attendanceRecords;
    mapping(address => mapping(uint256 => uint256[])) public studentAttendanceDates;
    
    // Events
    event UserRegistered(address indexed userAddress, string name, UserRole role);
    event ClassCreated(uint256 indexed classId, string className, string subject, address teacher);
    event StudentEnrolled(uint256 indexed classId, address indexed student);
    event AttendanceMarked(uint256 indexed classId, address indexed student, uint256 date, bool isPresent);
    
    // Modifiers
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }
    
    modifier onlyTeacher() {
        require(users[msg.sender].role == UserRole.Teacher, "Only teachers can perform this action");
        _;
    }
    
    modifier onlyRegistered() {
        require(users[msg.sender].isRegistered, "User not registered");
        _;
    }
    
    constructor() {
        admin = msg.sender;
        classCounter = 0;
    }
    
    // User Management
    function registerUser(string memory _name, string memory _email, UserRole _role) public {
        require(!users[msg.sender].isRegistered, "User already registered");
        require(_role == UserRole.Teacher || _role == UserRole.Student, "Invalid role");
        
        users[msg.sender] = User({
            name: _name,
            email: _email,
            role: _role,
            isRegistered: true
        });
        
        emit UserRegistered(msg.sender, _name, _role);
    }
    
    function getUser(address _userAddress) public view returns (string memory, string memory, UserRole, bool) {
        User memory user = users[_userAddress];
        return (user.name, user.email, user.role, user.isRegistered);
    }
    
    // Class Management
    function createClass(string memory _className, string memory _subject) public onlyTeacher {
        classCounter++;
        classes[classCounter] = Class({
            className: _className,
            subject: _subject,
            teacher: msg.sender,
            isActive: true
        });
        
        teacherClasses[msg.sender].push(classCounter);
        
        emit ClassCreated(classCounter, _className, _subject, msg.sender);
    }
    
    function enrollStudent(uint256 _classId, address _studentAddress) public onlyTeacher {
        require(classes[_classId].isActive, "Class not active");
        require(classes[_classId].teacher == msg.sender, "Not your class");
        require(users[_studentAddress].role == UserRole.Student, "Address is not a student");
        
        address[] memory enrolledStudents = classStudents[_classId];
        for(uint i = 0; i < enrolledStudents.length; i++) {
            require(enrolledStudents[i] != _studentAddress, "Student already enrolled");
        }
        
        classStudents[_classId].push(_studentAddress);
        studentClasses[_studentAddress].push(_classId);
        
        emit StudentEnrolled(_classId, _studentAddress);
    }
    
    function getClassDetails(uint256 _classId) public view returns (string memory, string memory, address, bool) {
        Class memory class = classes[_classId];
        return (class.className, class.subject, class.teacher, class.isActive);
    }
    
    function getClassStudents(uint256 _classId) public view returns (address[] memory) {
        return classStudents[_classId];
    }
    
    function getStudentClasses(address _student) public view returns (uint256[] memory) {
        return studentClasses[_student];
    }
    
    function getTeacherClasses(address _teacher) public view returns (uint256[] memory) {
        return teacherClasses[_teacher];
    }
    
    // Attendance Management
    function markAttendance(
        uint256 _classId,
        address _studentAddress,
        uint256 _date,
        bool _isPresent,
        string memory _remarks
    ) public onlyTeacher {
        require(classes[_classId].isActive, "Class not active");
        require(classes[_classId].teacher == msg.sender, "Not your class");
        require(users[_studentAddress].role == UserRole.Student, "Address is not a student");
        
        bytes32 recordHash = keccak256(abi.encodePacked(_studentAddress, _classId, _date));
        require(attendanceRecords[recordHash].date == 0, "Attendance already marked for this date");
        
        attendanceRecords[recordHash] = AttendanceRecord({
            classId: _classId,
            date: _date,
            isPresent: _isPresent,
            remarks: _remarks
        });
        
        studentAttendanceDates[_studentAddress][_classId].push(_date);
        
        emit AttendanceMarked(_classId, _studentAddress, _date, _isPresent);
    }
    
    function getAttendanceRecord(address _studentAddress, uint256 _classId, uint256 _date) 
        public view returns (bool, bool, string memory) 
    {
        bytes32 recordHash = keccak256(abi.encodePacked(_studentAddress, _classId, _date));
        AttendanceRecord memory record = attendanceRecords[recordHash];
        
        if(record.date == 0) {
            return (false, false, "");
        }
        
        return (true, record.isPresent, record.remarks);
    }
    
    function getStudentAttendanceDates(address _student, uint256 _classId) 
        public view returns (uint256[] memory) 
    {
        return studentAttendanceDates[_student][_classId];
    }
    
    function calculateAttendancePercentage(address _studentAddress, uint256 _classId) 
        public view returns (uint256, uint256, uint256) 
    {
        uint256[] memory dates = studentAttendanceDates[_studentAddress][_classId];
        uint256 totalClasses = dates.length;
        uint256 presentCount = 0;
        
        for(uint i = 0; i < dates.length; i++) {
            bytes32 recordHash = keccak256(abi.encodePacked(_studentAddress, _classId, dates[i]));
            if(attendanceRecords[recordHash].isPresent) {
                presentCount++;
            }
        }
        
        uint256 percentage = totalClasses > 0 ? (presentCount * 100) / totalClasses : 0;
        
        return (totalClasses, presentCount, percentage);
    }
}